import { pgTable, text, timestamp, date, time } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { staff } from "./staff.js";

export const staffPrivateAppointments = pgTable("staff_private_appointments", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  staffId: text("staff_id")
    .notNull()
    .references(() => staff.id, { onDelete: "cascade" }),
  appointmentDate: date("appointment_date").notNull(),
  startTime: time("start_time"),
  endTime: time("end_time"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type StaffPrivateAppointment =
  typeof staffPrivateAppointments.$inferSelect;
export type NewStaffPrivateAppointment =
  typeof staffPrivateAppointments.$inferInsert;
