import { Router, type IRouter } from "express";
import {
  CreateDesignRequestBody,
  CreateDesignRequestResponse,
} from "@workspace/api-zod";
import { db, designRequestsTable } from "@workspace/db";

const router: IRouter = Router();

router.post("/design-requests", async (req, res): Promise<void> => {
  const parsed = CreateDesignRequestBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn(
      { errors: parsed.error.message },
      "Rejected invalid polo design request",
    );
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [request] = await db
    .insert(designRequestsTable)
    .values({
      ...parsed.data,
      notes: parsed.data.notes ?? null,
      status: "queued",
    })
    .returning();

  res.status(201).json(CreateDesignRequestResponse.parse(request));
});

export default router;
