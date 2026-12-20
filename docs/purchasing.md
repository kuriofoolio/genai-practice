# Polo purchasing

The designer now has a separate **Buy now** path, alongside the original design-request form. It uses real Shopify Storefront carts and Shopify-hosted checkout, not a mock payment form.

## Catalog

- US$35 per customized polo.
- Black, Red, White, Gold, and Maroon.
- S, M, L, XL, XXL, XXXL, and XXXXL.
- Merchant-confirmed initial inventory: **50 for each color/size combination**, 35 variants and 1,750 polos total.
- Inventory is tracked in Shopify with overselling disabled. Never rerun initial stock setup to replenish stock automatically.
- Other preview colors remain available for design requests but are not purchasable.

Price and availability are read from Shopify, with a short catalog cache and a fresh stock check before cart creation. Shopify checks final checkout availability. Cart creation alone does not reserve inventory or prove payment.

## Buyer flow

1. Customize the existing polo preview, embroidery, thread, and country-inspired hem.
2. Enter contact details and choose an available size and quantity.
3. Review the design and subtotal, or return to edit.
4. Continue to Shopify. The server creates a cart whose line attributes include exact embroidery text, thread, hem inspiration/palette, N-to-ND treatment, and design notes. Color and size are real Shopify variant options.
5. Complete shipping and payment on Shopify, not in this app.

Draft details, size, quantity, and preview side are retained in browser **sessionStorage**, including after returning from checkout. Drafts are validated before restoration. A storage failure is disclosed before navigating; the buyer can explicitly choose to continue without recovery. Drafts are not durable accounts and are not guaranteed after closing the tab/browser.

## Payment readiness and merchant setup

**The checkout handoff works, but Shopify currently displays “This store can't accept payments right now.”** No real payment or order was submitted during implementation. Merchant store/payment activation is required before real sales.

`SHOPIFY_CHECKOUT_MODE` defaults to `preview`. That changes the app's disclosure and adds Shopify's development-preview `channel=online_store` URL parameter. **It does not force Shopify into payment test mode, disable a gateway, or prevent an order from being submitted on Shopify.** Do not enter real card details during testing.

Before inviting real buyers, the merchant must complete the Shopify store claim/ownership and plan setup as required, configure and verify the payment provider, shipping regions/rates, taxes, and legal policies, and confirm rights to sell branded Notre Dame merchandise. Remove development-preview behavior only when the store is intentionally ready for live checkout. These are merchant-owned actions; the app does not claim the store, collect banking credentials, or activate payment gateways.

The app does not declare a cart paid, does not fulfill orders, and has no Shopify order webhook/payment-status dashboard. Orders and payment status are managed in Shopify. Connecting Resend did not implement app-generated email confirmations. Any Shopify notifications depend on the merchant's Shopify setup.

## Technical boundaries

- `GET /api/commerce/polo`: current purchasable Shopify variants.
- `POST /api/commerce/checkout`: schema validation, nonblank required fields, matching product/color/size, integer quantities 1–50 and available stock, real Storefront cart creation, and checked HTTPS Shopify redirect.
- The server never accepts a browser-supplied price or currency.
- Checkout mutation is not automatically retried. UI locks prevent duplicate clicks, and a per-process rate guard limits checkout attempts. This is not a distributed anti-abuse service.
- Shopify Admin access is used only by the explicit merchant setup script through the Replit proxy. Buyer requests use the Storefront API server-side.
- Storefront connection settings are not sent to the browser or committed. No database records or credentials are exported.
- `scripts/setup-polo-shopify.mjs` refuses to overwrite existing stocked products. Its explicit zero-stock recovery mode is only for interrupted initialization, not normal inventory updates.

## Checks run during implementation

- Workspace TypeScript checks: passed.
- Frontend production build and API build: passed. Frontend retains the existing nonfatal tooltip sourcemap warning.
- Native Node tests: **13 passed**, covering country matching, checkout variant/quantity/URL validation, and draft recovery/safety.
- Real API checks: catalog returned 35 variants at US$35 with 50 each; invalid/missing data, blank embroidery, excessive quantity, and mismatched color were rejected; a valid request returned a real Shopify cart checkout URL. No payment was submitted.
- Browser verification passed for design preservation, size/quantity/pricing, invalid quantities, editable review, the real Shopify checkout handoff, and mobile layout. The first pass found a browser-Back pending-state bug and a stale subtotal for invalid quantities; both were fixed and the same tester's focused follow-up passed. Checkout still displayed Shopify's payment-setup blocker. These checks are not evidence of a completed payment.

Run the focused tests with Node.js 24:

```sh
node --test \
  artifacts/api-server/src/lib/polo-commerce-validation.test.ts \
  artifacts/nd-polo-designer/src/lib/polo-draft.test.ts \
  artifacts/nd-polo-designer/src/lib/country-patterns.test.ts
```
