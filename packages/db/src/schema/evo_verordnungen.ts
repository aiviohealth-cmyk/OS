import {
  pgTable,
  text,
  timestamp,
  varchar,
  pgEnum,
  jsonb,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { tiKimNachrichten } from "./ti_kim_nachrichten.js";

export const evoVerordnungstypEnum = pgEnum("evo_verordnungstyp", [
  "hilfsmittel",
  "heilmittel",
  "verbandsmittel",
  "hkp", // §37 SGB V — Häusliche Krankenpflege
]);

export const evoStatusEnum = pgEnum("evo_status", [
  "eingegangen",
  "bearbeitet",
  "abgerechnet",
  "abgelaufen",
  "storniert",
]);

export const evoVerordnungen = pgTable("evo_verordnungen", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),

  patientId: text("patient_id").references(() => patients.id, {
    onDelete: "set null",
  }),

  // Source KIM message (null for manually entered eVOs)
  kimNachrichtId: text("kim_nachricht_id").references(
    () => tiKimNachrichten.id,
    {
      onDelete: "set null",
    },
  ),

  verordnungstyp: evoVerordnungstypEnum("verordnungstyp").notNull(),
  status: evoStatusEnum("status").notNull().default("eingegangen"),

  // FHIR bundle identity
  fhirBundleId: varchar("fhir_bundle_id", { length: 100 }),
  fhirProfile: varchar("fhir_profile", { length: 255 }),

  // Prescription metadata extracted from FHIR bundle
  ausstelldatum: timestamp("ausstelldatum", { withTimezone: true }),
  gueltigBis: timestamp("gueltig_bis", { withTimezone: true }),
  versichertenNummer: varchar("versicherten_nummer", { length: 30 }), // KVNR for patient matching

  // Prescribing doctor
  arztLanr: varchar("arzt_lanr", { length: 9 }),
  arztName: varchar("arzt_name", { length: 255 }),
  arztBsnr: varchar("arzt_bsnr", { length: 9 }),

  // Full FHIR bundle stored for audit and re-processing
  fhirRawJson: jsonb("fhir_raw_json"),

  // Workflow fields
  notizen: text("notizen"),
  bearbeitetVon: text("bearbeitet_von"), // userId or agentId
  bearbeitetAm: timestamp("bearbeitet_am", { withTimezone: true }),
  abgerechnetAm: timestamp("abgerechnet_am", { withTimezone: true }),

  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type EvoVerordnung = typeof evoVerordnungen.$inferSelect;
export type NewEvoVerordnung = typeof evoVerordnungen.$inferInsert;
