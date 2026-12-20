// Server-only: extract only Storefront-facing fields, never Admin credentials.
const API_VERSION = "2026-04";
type StorefrontConfig = { shopDomain: string; storefrontAccessToken: string };
let cachedConfig: { value: StorefrontConfig; expiresAt: number } | undefined;

async function getConfig(forceRefresh = false): Promise<StorefrontConfig> {
  if (!forceRefresh && cachedConfig && cachedConfig.expiresAt > Date.now()) return cachedConfig.value;
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const identity = process.env.REPL_IDENTITY
    ? `repl ${process.env.REPL_IDENTITY}`
    : process.env.WEB_REPL_RENEWAL ? `depl ${process.env.WEB_REPL_RENEWAL}` : null;
  if (!hostname || !identity) throw new Error("Shopify connection is unavailable");
  const protocol = hostname.startsWith("localhost") ? "http" : "https";
  const url = new URL(`${protocol}://${hostname}/api/v2/connection`);
  url.searchParams.set("include_secrets", "true");
  url.searchParams.set("connector_names", "shopify-store");
  url.searchParams.set("refresh_policy", "none");
  const response = await fetch(url, {
    headers: { Accept: "application/json", X_REPLIT_TOKEN: identity },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Shopify connection unavailable (${response.status})`);
  const data = await response.json() as {
    items?: { settings?: { shop_domain?: string; storefront_access_token?: string } }[];
  };
  const settings = data.items?.[0]?.settings;
  if (!settings?.shop_domain || !settings.storefront_access_token) {
    throw new Error("Shopify Storefront settings are not provisioned");
  }
  const value = { shopDomain: settings.shop_domain, storefrontAccessToken: settings.storefront_access_token };
  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(value.shopDomain)) {
    throw new Error("Invalid Shopify shop domain");
  }
  cachedConfig = { value, expiresAt: Date.now() + 60_000 };
  return value;
}

export async function shopifyStorefrontRequest<T>(
  query: string,
  variables?: Record<string, unknown>,
  retry = true,
): Promise<T> {
  const config = await getConfig();
  const response = await fetch(`https://${config.shopDomain}/api/${API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": config.storefrontAccessToken },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(15_000),
  });
  if (retry && (response.status === 401 || response.status === 403)) {
    cachedConfig = undefined;
    await getConfig(true);
    return shopifyStorefrontRequest<T>(query, variables, false);
  }
  const result = await response.json() as { data?: T; errors?: { message: string }[] };
  if (!response.ok || result.errors?.length || !result.data) {
    // Avoid leaking provider payloads, tokens, or customer details into logs.
    throw new Error(`Shopify Storefront request failed (${response.status})`);
  }
  return result.data;
}
