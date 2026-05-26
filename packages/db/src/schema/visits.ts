import { pgTable, text, timestamp, integer, pgEnum } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { staff } from "./staff.js";
import { tours } from "./tours.js";

export const visitStatusEnum = pgEnum("visit_status", [
  "scheduled",
  "in_progress",
  "completed",
  "cancelled",
  "missed",
]);

export const moodStatusEnum = pgEnum("mood_status", [
  "happy",
  "calm",
  "anxious",
  "agitated",
  "depressed",
  "neutral",
  "unknown",
]);

export const visits = pgTable("visits", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  tourId: text("tour_id").references(() => tours.id, { onDelete: "set null" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "restrict" }),
  staffId: text("staff_id").references(() => staff.id, {
    onDelete: "restrict",
  }),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
  actualCheckinAt: timestamp("actual_checkin_at", { withTimezone: true }),
  actualCheckoutAt: timestamp("actual_checkout_at", { withTimezone: true }),
  status: visitStatusEnum("status").notNull().default("scheduled"),
  locationLat: integer("location_lat"),
  locationLon: integer("location_lon"),
  sortOrder: integer("sort_order").default(0),
  dementiaNote: text("dementia_note"),
  moodStatus: moodStatusEnum("mood_status"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Visit = typeof visits.$inferSelect;
export type NewVisit = typeof visits.$inferInsert;
