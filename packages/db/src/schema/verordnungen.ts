import { pgTable, text, timestamp, date, jsonb } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { carePlans } from "./care_plans.js";

// Verordnungen (ärztliche Verordnungen, QR-Scan-Workflow)
export const verordnungen = pgTable("verordnungen", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "restrict" }),
  // DSGVO: qrRaw standardmäßig nicht speichern (nur strukturierte Felder)
  qrRaw: text("qr_raw"),
  verordnungArt: text("verordnung_art").notNull(),
  ausstellungsDatum: date("ausstellungs_datum").notNull(),
  gueltigVon: date("gueltig_von"),
  gueltigBis: date("gueltig_bis"),
  arztName: text("arzt_name"),
  arztLanr: text("arzt_lanr"),
  arztBsnr: text("arzt_bsnr"),
  diagnoseIcd: text("diagnose_icd").array().default([]),
  leistungen: jsonb("leistungen")
    .$type<{ code: string; beschreibung: string; menge: number }[]>()
    .default([]),
  status: text("status").notNull().default("active"),
  carePlanId: text("care_plan_id").references(() => carePlans.id),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export type Verordnung = typeof verordnungen.$inferSelect;
export type NewVerordnung = typeof verordnungen.$inferInsert;
