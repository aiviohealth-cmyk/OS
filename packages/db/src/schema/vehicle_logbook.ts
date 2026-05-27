import { integer, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { tours } from "./tours.js";

export const vehicleLogbookReasonEnum = pgEnum("vehicle_logbook_reason", [
  "tour",
  "maintenance",
  "private_use",
  "other",
]);

export const vehicleLogbookStatusEnum = pgEnum("vehicle_logbook_status", [
  "active",
  "completed",
  "cancelled",
]);

export const vehicleLogbook = pgTable("vehicle_logbook", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  vehicleId: text("vehicle_id").notNull(),
  userId: text("user_id").notNull(),
  tourId: text("tour_id").references(() => tours.id, { onDelete: "set null" }),
  reason: vehicleLogbookReasonEnum("reason").notNull(),
  status: vehicleLogbookStatusEnum("status").notNull().default("active"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  startMileage: integer("start_mileage"),
  endMileage: integer("end_mileage"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type VehicleLogbook = typeof vehicleLogbook.$inferSelect;
export type NewVehicleLogbook = typeof vehicleLogbook.$inferInsert;
