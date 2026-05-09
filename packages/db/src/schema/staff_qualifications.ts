import { pgTable, text, timestamp, date } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { staff } from "./staff.js";

export const staffQualifications = pgTable("staff_qualifications", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  staffId: text("staff_id")
    .notNull()
    .references(() => staff.id, { onDelete: "cascade" }),
  qualificationName: text("qualification_name").notNull(),
  issuedAt: date("issued_at"),
  expiresAt: date("expires_at"),
  certificateStorageKey: text("certificate_storage_key"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type StaffQualification = typeof staffQualifications.$inferSelect;
export type NewStaffQualification = typeof staffQualifications.$inferInsert;
