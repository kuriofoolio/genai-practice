import { strict as assert } from "node:assert";
import { test } from "node:test";
import { checkedCheckoutUrl, validateSelection } from "./polo-commerce-validation.ts";

const variant = { id: "gid://shopify/ProductVariant/123", color: "black", size: "M", amount: "35.0", currency: "USD", available: true, stock: 50 };
const selection = { variantId: variant.id, color: "black", size: "M", quantity: 2 };
test("valid catalog selection uses Shopify's server-owned price", () => {
  assert.equal(validateSelection([variant], selection).amount, "35.0");
});
test("tampered variant, color, and size cannot be purchased", () => {
  for (const changed of [{ variantId: "foreign" }, { color: "navy" }, { size: "XS" }]) {
    assert.throws(() => validateSelection([variant], { ...selection, ...changed }), /matching size/);
  }
});
test("zero, fractional, excessive and unavailable quantities are rejected", () => {
  for (const quantity of [0, -1, 1.5, 51, NaN]) {
    assert.throws(() => validateSelection([variant], { ...selection, quantity }), /whole quantity/);
  }
  assert.throws(() => validateSelection([{ ...variant, stock: 1 }], selection), /no longer available/);
  assert.throws(() => validateSelection([{ ...variant, available: false }], selection), /no longer available/);
});
test("only secure Shopify checkout URLs are accepted", () => {
  assert.equal(new URL(checkedCheckoutUrl("https://example.myshopify.com/checkouts/abc", true)).searchParams.get("channel"), "online_store");
  assert.equal(new URL(checkedCheckoutUrl("https://checkout.shopify.com/abc", false)).searchParams.has("channel"), false);
  for (const url of ["http://example.myshopify.com/x", "https://evil.com/x", "https://shopify.com.evil.com/x", "https://user:pass@example.myshopify.com/x", "javascript:alert(1)"]) {
    assert.throws(() => checkedCheckoutUrl(url, false));
  }
});
