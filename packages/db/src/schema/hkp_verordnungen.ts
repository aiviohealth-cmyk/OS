import { pgTable, text, date, uuid, pgEnum, timestamp } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";

export const hkpGenehmigungStatusEnum = pgEnum("hkp_genehmigung_status", [
  "ausstehend",
  "genehmigt",
  "abgelehnt",
]);

// HKP-Status for patients table (Überleitungsmanagement)
export const hkpStatusEnum = pgEnum("hkp_status", ["active", "expired", "expiring_soon", "none"]);

export const hkpVerordnungen = pgTable("hkp_verordnungen", {
  id: uuid("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  arztId: text("arzt_id"),
  verordnungsdatum: date("verordnungsdatum", { mode: "date" }).notNull(),
  icd10Codes: text("icd10_codes").array().notNull().default([]),
  laufzeitVon: date("laufzeit_von", { mode: "date" }).notNull(),
  laufzeitBis: date("laufzeit_bis", { mode: "date" }).notNull(),
  leistungsart: text("leistungsart").notNull(),
  genehmigungStatus: hkpGenehmigungStatusEnum("genehmigung_status").notNull().default("ausstehend"),
  genehmigungDatum: date("genehmigung_datum", { mode: "date" }),
  carePlanId: text("care_plan_id"), // FK to care_plans.id exists at DB level (migration 0077); omitted here to break circular import
  notizen: text("notizen"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type HkpVerordnung = typeof hkpVerordnungen.$inferSelect;
export type NewHkpVerordnung = typeof hkpVerordnungen.$inferInsert;
