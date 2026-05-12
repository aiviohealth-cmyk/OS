import { pgTable, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

export const vehicleDriverAssignmentStatusEnum = pgEnum("vehicle_driver_assignment_status", [
  "active",
  "inactive",
]);

export const vehicleDriverAssignments = pgTable("vehicle_driver_assignments", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  vehicleId: text("vehicle_id").notNull(),
  userId: text("user_id").notNull(),
  status: vehicleDriverAssignmentStatusEnum("status").notNull().default("active"),
  validFrom: timestamp("valid_from", { withTimezone: true }).notNull(),
  validTo: timestamp("valid_to", { withTimezone: true }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type VehicleDriverAssignment = typeof vehicleDriverAssignments.$inferSelect;
export type NewVehicleDriverAssignment = typeof vehicleDriverAssignments.$inferInsert;
