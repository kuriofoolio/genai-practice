import { Router, type IRouter } from "express";
import { CreatePoloCheckoutBody, CreatePoloCheckoutResponse, GetPoloCatalogResponse } from "@workspace/api-zod";
import { createPoloCheckout, getPoloCatalog } from "../lib/polo-commerce";

const router: IRouter = Router();
// Per-process abuse guard; Shopify remains authoritative for checkout and stock.
const attempts = new Map<string, { count: number; expires: number }>();
router.get("/commerce/polo", async (req, res): Promise<void> => {
  try {
    const catalog = await getPoloCatalog();
    res.set("Cache-Control", "no-store").json(GetPoloCatalogResponse.parse(catalog));
  } catch {
    req.log.warn("Polo catalog is unavailable");
    res.status(503).json({ error: "Purchasing is temporarily unavailable. Your design can still be edited or submitted for review." });
  }
});

router.post("/commerce/checkout", async (req, res): Promise<void> => {
  const now = Date.now();
  for (const [key, entry] of attempts) if (entry.expires <= now) attempts.delete(key);
  const key = req.ip ?? "unknown";
  const entry = attempts.get(key) ?? { count: 0, expires: now + 60_000 };
  if (entry.count >= 12 || attempts.size > 10_000) {
    res.set("Retry-After", "60").status(429).json({ error: "Please wait one minute before opening another checkout." });
    return;
  }
  entry.count++;
  attempts.set(key, entry);
  const parsed = CreatePoloCheckoutBody.safeParse(req.body);
  if (!parsed.success || !parsed.data.design.name.trim() || !parsed.data.design.embroideryText.trim()) {
    res.status(400).json({ error: "Enter your name, a valid email, and 1–24 characters of embroidery, then choose a size and a whole quantity from 1 to 50." });
    return;
  }
  try {
    const result = await createPoloCheckout(parsed.data);
    res.set("Cache-Control", "no-store").status(201).json(CreatePoloCheckoutResponse.parse(result));
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    // Only curated selection errors may be returned to the client.
    const selectionErrors = [
      "Choose a purchasable color and matching size.",
      "Choose a whole quantity from 1 to 50.",
      "That size and quantity are no longer available. Please review the latest stock.",
      "Shopify could not accept this selection. Please review stock and contact details, then try again.",
      "Shopify changed the available quantity. Please review your selection before continuing.",
    ];
    if (selectionErrors.includes(message)) {
      res.status(409).json({ error: message });
      return;
    }
    req.log.warn("Shopify checkout could not be created");
    res.status(503).json({ error: "We couldn’t open Shopify checkout. No payment was taken here. Your design is unchanged; please try again." });
  }
});
export default router;
