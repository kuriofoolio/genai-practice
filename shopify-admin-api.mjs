// Merchant setup only. Buyer traffic must use the Storefront API.
const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
const token = process.env.REPL_IDENTITY
  ? `repl ${process.env.REPL_IDENTITY}`
  : process.env.WEB_REPL_RENEWAL
    ? `depl ${process.env.WEB_REPL_RENEWAL}`
    : null;
const [bodyJson, pathArg] = process.argv.slice(2);
if (!hostname || !token) throw new Error("Missing Replit connector environment");
if (!bodyJson) throw new Error("Supply a JSON GraphQL request");
const protocol = hostname.startsWith("localhost") ? "http" : "https";
const response = await fetch(`${protocol}://${hostname}/api/v2/proxy${pathArg || "/admin/api/2026-04/graphql.json"}`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-Replit-Token": token,
    "Connector-Name": "shopify-store",
  },
  body: bodyJson,
  signal: AbortSignal.timeout(30_000),
});
const result = await response.json();
console.log(JSON.stringify(result, null, 2));
function hasUserErrors(node) {
  if (!node || typeof node !== "object") return false;
  if (Array.isArray(node)) return node.some(hasUserErrors);
  if (node.userErrors?.length) return true;
  return Object.values(node).some(hasUserErrors);
}
if (!response.ok || result.errors?.length || hasUserErrors(result.data)) process.exitCode = 1;
