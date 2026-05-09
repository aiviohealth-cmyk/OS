import { pgTable, text, timestamp, integer, pgEnum } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

export const vehicleTypeEnum = pgEnum("vehicle_type", [
  "pkw",
  "transporter",
  "fahrrad",
  "e-bike",
  "other",
]);

export const vehicleStatusEnum = pgEnum("vehicle_status", [
  "active",
  "inactive",
  "in_maintenance",
]);

export const vehicles = pgTable("vehicles", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  licensePlate: text("license_plate"),
  type: vehicleTypeEnum("type").notNull(),
  capacityPersons: integer("capacity_persons").notNull().default(1),
  notes: text("notes"),
  status: vehicleStatusEnum("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Vehicle = typeof vehicles.$inferSelect;
export type NewVehicle = typeof vehicles.$inferInsert;
