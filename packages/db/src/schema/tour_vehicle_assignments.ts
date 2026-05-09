import { pgTable, text, timestamp, date } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { tours } from "./tours.js";
import { vehicles } from "./vehicles.js";
import { staff } from "./staff.js";

export const tourVehicleAssignments = pgTable("tour_vehicle_assignments", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  tourId: text("tour_id")
    .notNull()
    .references(() => tours.id, { onDelete: "cascade" }),
  vehicleId: text("vehicle_id")
    .notNull()
    .references(() => vehicles.id, { onDelete: "restrict" }),
  assignedDate: date("assigned_date").notNull(),
  assignedByStaffId: text("assigned_by_staff_id").references(() => staff.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type TourVehicleAssignment = typeof tourVehicleAssignments.$inferSelect;
export type NewTourVehicleAssignment =
  typeof tourVehicleAssignments.$inferInsert;
