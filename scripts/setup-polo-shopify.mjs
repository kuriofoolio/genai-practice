// Explicit merchant-approved catalog setup. Never run on server startup.
// Existing inventory is NEVER reset by this script.
import { execFileSync } from "node:child_process";

function graphql(query, variables = {}) {
  const result = JSON.parse(execFileSync(process.execPath, ["shopify-admin-api.mjs", JSON.stringify({ query, variables })], {
    cwd: new URL("..", import.meta.url),
    encoding: "utf8",
    timeout: 45_000,
    maxBuffer: 4_000_000,
  }));
  return result.data;
}
const handle = "custom-notre-dame-polo";
const colors = ["Black", "Red", "White", "Gold", "Maroon"];
const sizes = ["S", "M", "L", "XL", "XXL", "XXXL", "XXXXL"];
const setup = graphql(`query {
  shop { currencyCode }
  currentAppInstallation { publication { id name } }
  locations(first:1) { nodes { id name } }
  products(first:1,query:"handle:${handle}") { nodes { id handle } }
}`);
if (setup.shop.currencyCode !== "USD") throw new Error("Shop currency must be USD; no catalog changes made");
const existing = setup.products.nodes[0];
const resumeId = process.argv.find(arg => arg.startsWith("--resume-zero-stock="))?.split("=")[1];
if (existing && resumeId !== existing.id) throw new Error("Polo product already exists; refusing to reset prices or inventory");
const locationId = setup.locations.nodes[0]?.id;
const publicationId = setup.currentAppInstallation.publication?.id;
if (!locationId || !publicationId) throw new Error("Shop location or Replit publication unavailable");

let productId = existing?.id;
if (existing) {
  const check = graphql(`query($id:ID!,$publicationId:ID!) {
    product(id:$id) { publishedOnPublication(publicationId:$publicationId) variants(first:100) { nodes { inventoryQuantity price } } }
  }`, { id: existing.id, publicationId }).product;
  // Replit's channel can auto-publish newly created active products. Recovery
  // requires the explicit product ID AND untouched zero stock on every variant.
  if (check.variants.nodes.some(v => v.inventoryQuantity !== 0 || Number(v.price) !== 35)) {
    throw new Error("Refusing to initialize an existing stocked or repriced product");
  }
}
if (!productId) {
const created = graphql(`mutation($product:ProductCreateInput!) {
  productCreate(product:$product) { product { id handle } userErrors { field message } }
}`, {
  product: {
    title: "Customized Notre Dame Polo",
    handle,
    status: "ACTIVE",
    descriptionHtml: "<p>Customized polo with chest embroidery and a country-inspired geometric hem. US$35 per polo. Review your design, size, and quantity before checkout. Shipping and taxes are calculated at checkout.</p>",
    productOptions: [
      { name: "Color", values: colors.map(name => ({ name })) },
      { name: "Size", values: sizes.map(name => ({ name })) },
    ],
  },
});
productId = created.productCreate.product?.id;
if (!productId) throw new Error("Product creation returned no ID");
graphql(`mutation($productId:ID!,$variants:[ProductVariantsBulkInput!]!) {
  productVariantsBulkCreate(productId:$productId,variants:$variants,strategy:REMOVE_STANDALONE_VARIANT) {
    productVariants { id } userErrors { field message }
  }
}`, {
  productId,
  variants: colors.flatMap(color => sizes.map(size => ({
    optionValues: [{ optionName: "Color", name: color }, { optionName: "Size", name: size }],
    price: "35.00",
    inventoryPolicy: "DENY",
    inventoryItem: { requiresShipping: true, tracked: true },
  }))),
});
}
const product = graphql(`query($id:ID!) {
  product(id:$id) { variants(first:100) { nodes { id title inventoryItem { id inventoryLevels(first:10) { nodes { location { id } } } } } } }
}`, { id: productId }).product;
const variants = product.variants.nodes;
if (variants.length !== 35) throw new Error(`Expected 35 variants, found ${variants.length}; product not published`);
graphql(`mutation($productId:ID!,$variants:[ProductVariantsBulkInput!]!) {
  productVariantsBulkUpdate(productId:$productId,variants:$variants) {
    productVariants { id price } userErrors { field message }
  }
}`, { productId, variants: variants.map(variant => ({ id: variant.id, price: "35.00", inventoryPolicy: "DENY" })) });

// Bounded batches keep the Admin query cost below Shopify's throttle allowance.
for (let start = 0; start < variants.length; start += 5) {
  const batch = variants.slice(start, start + 5);
  graphql(`mutation {
    ${batch.map((v, i) => `track${i}:inventoryItemUpdate(id:"${v.inventoryItem.id}",input:{tracked:true}) {
      inventoryItem { id tracked } userErrors { field message }
    }`).join("\n")}
  }`);
  const inactive = batch.filter(v => !v.inventoryItem.inventoryLevels.nodes.some(level => level.location.id === locationId));
  if (inactive.length) graphql(`mutation {
    ${inactive.map((v, i) => `activate${i}:inventoryActivate(inventoryItemId:"${v.inventoryItem.id}",locationId:"${locationId}") @idempotent(key:"polo-activate-${v.inventoryItem.id.split("/").pop()}") {
      inventoryLevel { id } userErrors { field message }
    }`).join("\n")}
  }`);
}
graphql(`mutation($input:InventorySetQuantitiesInput!) {
  inventorySetQuantities(input:$input) @idempotent(key:"polo-initial-stock-${productId.split("/").pop()}") { inventoryAdjustmentGroup { reason } userErrors { field message } }
}`, { input: {
  name: "available",
  reason: "correction",
  quantities: variants.map(v => ({ inventoryItemId: v.inventoryItem.id, locationId, quantity: 50, changeFromQuantity: 0 })),
} });
graphql(`mutation($id:ID!,$publicationId:ID!) {
  publishablePublish(id:$id,input:[{publicationId:$publicationId}]) {
    publishable { publishedOnPublication(publicationId:$publicationId) }
    userErrors { field message }
  }
}`, { id: productId, publicationId });
console.log(JSON.stringify({ productId, handle, variants: variants.length, price: "35.00", currency: "USD", stockPerVariant: 50, totalStock: 1750, publication: setup.currentAppInstallation.publication.name }));
