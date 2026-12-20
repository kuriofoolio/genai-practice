export type SaleVariant = {
  id: string; color: string; size: string; amount: string;
  currency: string; available: boolean; stock: number;
};

export function validateSelection(
  variants: SaleVariant[],
  selection: { variantId: string; color: string; size: string; quantity: number },
): SaleVariant {
  const variant = variants.find(v => v.id === selection.variantId);
  if (!variant || variant.color !== selection.color || variant.size !== selection.size) {
    throw new Error("Choose a purchasable color and matching size.");
  }
  if (!Number.isInteger(selection.quantity) || selection.quantity < 1 || selection.quantity > 50) {
    throw new Error("Choose a whole quantity from 1 to 50.");
  }
  if (!variant.available || selection.quantity > variant.stock) {
    throw new Error("That size and quantity are no longer available. Please review the latest stock.");
  }
  return variant;
}

export function checkedCheckoutUrl(value: string, preview: boolean): string {
  const url = new URL(value);
  const host = url.hostname.toLowerCase();
  if (url.protocol !== "https:" || url.username || url.password || url.port ||
      !(host.endsWith(".myshopify.com") || host === "checkout.shopify.com" || host === "shopify.com")) {
    throw new Error("Shopify returned an unexpected checkout address.");
  }
  if (preview) url.searchParams.set("channel", "online_store");
  return url.toString();
}
