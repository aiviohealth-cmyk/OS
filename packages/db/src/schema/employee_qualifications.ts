import { date, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { staff } from "./staff.js";
import { tenants } from "./tenants.js";
import { qualifications } from "./qualifications.js";

export const employeeQualifications = pgTable("employee_qualifications", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  staffId: text("staff_id")
    .notNull()
    .references(() => staff.id, { onDelete: "cascade" }),
  qualificationId: text("qualification_id")
    .notNull()
    .references(() => qualifications.id, { onDelete: "cascade" }),
  issuedAt: date("issued_at"),
  expiresAt: date("expires_at"),
  certificateStorageKey: text("certificate_storage_key"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type EmployeeQualification = typeof employeeQualifications.$inferSelect;
export type NewEmployeeQualification = typeof employeeQualifications.$inferInsert;
