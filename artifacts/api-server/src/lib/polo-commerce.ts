import type { CreatePoloCheckoutBody } from "@workspace/api-zod";
import { shopifyStorefrontRequest } from "./shopifyStorefrontClient";
import { checkedCheckoutUrl, validateSelection, type SaleVariant } from "./polo-commerce-validation";

const HANDLE = "custom-notre-dame-polo";
const COLORS = new Set(["black", "red", "white", "gold", "maroon"]);
const SIZES = new Set(["S", "M", "L", "XL", "XXL", "XXXL", "XXXXL"]);
export const checkoutMode = () => process.env.SHOPIFY_CHECKOUT_MODE === "live" ? "live" as const : "preview" as const;
type Catalog = { title: string; checkoutMode: "preview" | "live"; variants: SaleVariant[] };
let catalogCache: { value: Catalog; expires: number } | undefined;
const CATALOG_QUERY = `query Polo($handle:String!) {
  product(handle:$handle) {
    title
    variants(first:100) { nodes {
      id availableForSale quantityAvailable
      selectedOptions { name value }
      price { amount currencyCode }
    } }
  }
}`;
type CatalogData = { product: null | { title: string; variants: { nodes: {
  id: string; availableForSale: boolean; quantityAvailable: number | null;
  selectedOptions: { name: string; value: string }[];
  price: { amount: string; currencyCode: string };
}[] } } };

export async function getPoloCatalog(forceFresh = false): Promise<Catalog> {
  if (!forceFresh && catalogCache && catalogCache.expires > Date.now()) return catalogCache.value;
  const result = await shopifyStorefrontRequest<CatalogData>(CATALOG_QUERY, { handle: HANDLE });
  if (!result.product) throw new Error("The polo catalog is not ready yet.");
  const variants = result.product.variants.nodes.flatMap(v => {
    const color = v.selectedOptions.find(o => o.name === "Color")?.value.toLowerCase();
    const size = v.selectedOptions.find(o => o.name === "Size")?.value;
    if (!color || !size || !COLORS.has(color) || !SIZES.has(size)) return [];
    // Do not offer untracked stock or a price/currency we cannot display safely.
    const stock = Math.max(0, v.quantityAvailable ?? 0);
    if (!/^\d+(\.\d{1,2})?$/.test(v.price.amount) || Number(v.price.amount) <= 0 || v.price.currencyCode !== "USD") return [];
    return [{
      id: v.id, color, size, amount: v.price.amount, currency: v.price.currencyCode,
      available: v.availableForSale && stock > 0, stock,
    }];
  });
  if (!variants.length) throw new Error("No purchasable polo variants are configured.");
  const value = { title: result.product.title, checkoutMode: checkoutMode(), variants };
  catalogCache = { value, expires: Date.now() + 30_000 };
  return value;
}

const CART_CREATE = `mutation PoloCart($input:CartInput!) {
  cartCreate(input:$input) {
    cart {
      checkoutUrl
      lines(first:1) { nodes { quantity merchandise { ... on ProductVariant { id } } } }
    }
    userErrors { field message }
    warnings { code message }
  }
}`;
type CheckoutInput = typeof CreatePoloCheckoutBody._output;
type CartData = { cartCreate: {
  cart: null | { checkoutUrl: string; lines: { nodes: { quantity: number; merchandise: { id: string } }[] } };
  userErrors: { field?: string[]; message: string }[];
  warnings?: { code: string; message: string }[];
} };

export async function createPoloCheckout(input: CheckoutInput) {
  const catalog = await getPoloCatalog(true);
  const variant = validateSelection(catalog.variants, {
    variantId: input.variantId, color: input.design.poloColor, size: input.size, quantity: input.quantity,
  });
  const design = input.design;
  const attributes = [
    { key: "Embroidery text", value: design.embroideryText },
    { key: "Thread color", value: design.threadColor },
    { key: "Hem inspiration", value: input.hemCountry },
    { key: "Hem palette", value: input.hemColors },
    { key: "Chest logo rule", value: "Replace only the first typed N (case-insensitive) with the ND mark; keep later Ns as letters. No standalone logo." },
    { key: "Design notes", value: design.notes?.trim() || "None" },
  ];
  const result = await shopifyStorefrontRequest<CartData>(CART_CREATE, {
    input: {
      buyerIdentity: { email: design.email.trim() },
      attributes: [{ key: "Customer name", value: design.name.trim() }],
      lines: [{ merchandiseId: variant.id, quantity: input.quantity, attributes }],
    },
  });
  const created = result.cartCreate;
  if (created.userErrors.length || created.warnings?.length) {
    throw new Error("Shopify could not accept this selection. Please review stock and contact details, then try again.");
  }
  const line = created.cart?.lines.nodes[0];
  if (!created.cart || !line || line.quantity !== input.quantity || line.merchandise.id !== variant.id) {
    throw new Error("Shopify changed the available quantity. Please review your selection before continuing.");
  }
  return {
    checkoutUrl: checkedCheckoutUrl(created.cart.checkoutUrl, checkoutMode() === "preview"),
    checkoutMode: checkoutMode(),
  };
}
