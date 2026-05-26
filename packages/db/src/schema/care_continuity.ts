import { pgTable, text, timestamp, boolean } from "drizzle-orm/pg-core";
import { patients } from "./patients.js";
import { staff } from "./staff.js";
import { tenants } from "./tenants.js";

export const careContinuity = pgTable("care_continuity", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  clientId: text("client_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  primaryCaregiverId: text("primary_caregiver_id")
    .notNull()
    .references(() => staff.id, { onDelete: "restrict" }),
  activeSince: timestamp("active_since", { withTimezone: true }).notNull(),
  changeAlertEnabled: boolean("change_alert_enabled").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CareContinuity = typeof careContinuity.$inferSelect;
export type NewCareContinuity = typeof careContinuity.$inferInsert;
