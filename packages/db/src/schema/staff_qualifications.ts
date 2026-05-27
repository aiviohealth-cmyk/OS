import { date, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { staff } from "./staff.js";
import { tenants } from "./tenants.js";

export const qualificationCategoryEnum = pgEnum("qualification_category_type", [
  "berufsabschluss",
  "zusatzqualifikation",
  "fortbildung",
  "impfnachweis",
  "sprachnachweis",
]);

export const impfTypEnum = pgEnum("impf_typ_type", [
  "covid",
  "hepatitis_b",
  "masern",
  "tuberkulose",
  "influenza",
]);

export const staffQualifications = pgTable("staff_qualifications", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  staffId: text("staff_id")
    .notNull()
    .references(() => staff.id, { onDelete: "cascade" }),
  qualificationName: text("qualification_name").notNull(),
  qualificationCategory: qualificationCategoryEnum("qualification_category")
    .notNull()
    .default("berufsabschluss"),
  impfTyp: impfTypEnum("impf_typ"),
  expiryDate: date("expiry_date"),
  issuedAt: date("issued_at"),
  expiresAt: date("expires_at"),
  certificateStorageKey: text("certificate_storage_key"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type StaffQualification = typeof staffQualifications.$inferSelect;
export type NewStaffQualification = typeof staffQualifications.$inferInsert;
