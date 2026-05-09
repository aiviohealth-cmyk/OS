import {
  pgTable,
  text,
  timestamp,
  doublePrecision,
  pgEnum,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { visits } from "./visits.js";

export const checkEventTypeEnum = pgEnum("check_event_type", [
  "check_in",
  "check_out",
]);

// Stores GPS + timestamp evidence for visit check-in/check-out events.
export const checkEvents = pgTable("check_events", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  visitId: text("visit_id")
    .notNull()
    .references(() => visits.id, { onDelete: "cascade" }),
  type: checkEventTypeEnum("type").notNull(),
  clientTimestamp: timestamp("client_timestamp", {
    withTimezone: true,
  }).notNull(),
  gpsLat: doublePrecision("gps_lat"),
  gpsLng: doublePrecision("gps_lng"),
  deviceId: text("device_id"),
  syncedAt: timestamp("synced_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type CheckEvent = typeof checkEvents.$inferSelect;
export type NewCheckEvent = typeof checkEvents.$inferInsert;
