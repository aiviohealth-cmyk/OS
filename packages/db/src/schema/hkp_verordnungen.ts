import { sql } from "drizzle-orm";
import { date, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { patients } from "./patients.js";
import { tenants } from "./tenants.js";

export const hkpVerordnungen = pgTable("hkp_verordnungen", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  arztId: text("arzt_id"),
  verordnungsdatum: date("verordnungsdatum").notNull(),
  icd10Codes: text("icd10_codes").array().notNull().default(sql`'{}'`),
  laufzeitVon: date("laufzeit_von").notNull(),
  laufzeitBis: date("laufzeit_bis").notNull(),
  leistungsart: text("leistungsart").notNull(),
  genehmigungStatus: text("genehmigung_status").notNull().default("ausstehend"),
  genehmigungDatum: date("genehmigung_datum"),
  notizen: text("notizen"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type HkpVerordnung = typeof hkpVerordnungen.$inferSelect;
export type NewHkpVerordnung = typeof hkpVerordnungen.$inferInsert;
