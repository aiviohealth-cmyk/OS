import { pgTable, text, uuid, timestamp, pgEnum, numeric } from "drizzle-orm/pg-core";
import { patients } from "./patients.js";
import { hkpVerordnungen } from "./hkp_verordnungen.js";

export const narcoticAdministrationStatusEnum = pgEnum("narcotic_administration_status", [
  "administered",
  "cancelled",
  "error",
]);

/**
 * BtM-Verordnung (aus HKP-Integration)
 * Reference: BtMG §13, BtMVV §9
 */
export const narcoticPrescriptions = pgTable("narcotic_prescriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  hkpVerordnungId: uuid("hkp_verordnung_id")
    .notNull()
    .references(() => hkpVerordnungen.id, { onDelete: "cascade" }),
  praeparatName: text("praeparat_name").notNull(), // z.B. "Morphium 10mg"
  wirkstoff: text("wirkstoff").notNull(), // z.B. "Morphinhydrochlorid"
  menge: numeric("menge", { precision: 10, scale: 2 }).notNull(),
  einheit: text("einheit").notNull(), // z.B. "mg", "ml", "Tropfen"
  dosierung: text("dosierung").notNull(), // z.B. "2-2-2-2" or "nach Bedarf"
  verordnungsdatum: timestamp("verordnungsdatum", { withTimezone: true }).notNull().defaultNow(),
  gueltigAb: timestamp("gueltig_ab", { withTimezone: true }).notNull(),
  gueltigBis: timestamp("gueltig_bis", { withTimezone: true }).notNull(),
  apothekenId: text("apotheken_id"), // Optional: Apotheke die geliefert hat
  status: text("status").notNull().default("active"), // active, expired, cancelled
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * BtM-Gabe-Dokumentation
 * Reference: BtMG §13, BtMVV §9 (Dokumentationspflicht)
 * Digitale Signatur rechtsgleich per BMG-Empfehlung 2022 bei 2FA-Login
 */
export const narcoticAdministrations = pgTable("narcotic_administrations", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  prescriptionId: uuid("prescription_id")
    .notNull()
    .references(() => narcoticPrescriptions.id, { onDelete: "restrict" }),
  praeparatName: text("praeparat_name").notNull(),
  wirkstoff: text("wirkstoff").notNull(),
  menge: numeric("menge", { precision: 10, scale: 2 }).notNull(),
  einheit: text("einheit").notNull(),
  zeitpunkt: timestamp("zeitpunkt", { withTimezone: true }).notNull(),
  status: narcoticAdministrationStatusEnum("status").notNull().default("administered"),
  pflegekraftId: uuid("pflegekraft_id").notNull(), // staff user id
  pflegekraftSignatur: text("pflegekraft_signatur").notNull(), // 2FA-signierter Login
  notizen: text("notizen"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type NarcoticPrescription = typeof narcoticPrescriptions.$inferSelect;
export type NewNarcoticPrescription = typeof narcoticPrescriptions.$inferInsert;

export type NarcoticAdministration = typeof narcoticAdministrations.$inferSelect;
export type NewNarcoticAdministration = typeof narcoticAdministrations.$inferInsert;
