import {
  pgTable,
  text,
  timestamp,
  varchar,
  boolean,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { staff } from "./staff.js";

// Private staff appointments that block scheduling.
// Only the owning staff member can see the title/description.
// Admins see these as an opaque "blocked" period only.
export const privateAppointments = pgTable("private_appointments", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  staffId: text("staff_id")
    .notNull()
    .references(() => staff.id, { onDelete: "cascade" }),
  appointmentDate: varchar("appointment_date", { length: 10 }).notNull(), // YYYY-MM-DD
  startTime: varchar("start_time", { length: 5 }), // HH:MM
  endTime: varchar("end_time", { length: 5 }), // HH:MM
  allDay: boolean("all_day").notNull().default(false),
  title: text("title"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type PrivateAppointment = typeof privateAppointments.$inferSelect;
export type NewPrivateAppointment = typeof privateAppointments.$inferInsert;
