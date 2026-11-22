import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const designRequestsTable = pgTable("design_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  poloColor: text("polo_color").notNull(),
  embroideryText: text("embroidery_text").notNull(),
  threadColor: text("thread_color").notNull(),
  notes: text("notes"),
  status: text("status").notNull().default("queued"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertDesignRequestSchema = createInsertSchema(
  designRequestsTable,
).omit({ id: true, createdAt: true });

export type InsertDesignRequest = z.infer<typeof insertDesignRequestSchema>;
export type DesignRequestRecord = typeof designRequestsTable.$inferSelect;
