import { pgTable, text, integer, date, timestamp, unique } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { leistungsnachweise } from "./leistungsnachweise.js";

// §37b SGB V — Spezialisierte ambulante Palliativversorgung (SAPV)
// Billed via Kassenärztliche Vereinigung (KV), not Pflegekasse.
// Requires separate SAPV-Team Zulassung per KV-Region.
export const sapvVertraege = pgTable(
  "sapv_vertraege",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    // KV-Region identifier (e.g. 'KV_NORDRHEIN', 'KV_WESTFALEN_LIPPE', 'KV_HESSEN', 'KV_BAYERN')
    kvRegion: text("kv_region").notNull(),
    vertragsnummer: text("vertragsnummer"),
    validFrom: date("valid_from").notNull(),
    validUntil: date("valid_until"),
    tagessatzCents: integer("tagessatz_cents"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    uniqueVertrag: unique().on(table.tenantId, table.kvRegion, table.validFrom),
  })
);

export const sapvLeistungsartValues = [
  "koordination",
  "schmerztherapie",
  "symptomkontrolle",
  "pflegeleistung",
  "krisenintervention",
  "angehoerigenbegleitung",
  "nachtwache",
] as const;

export type SapvLeistungsart = (typeof sapvLeistungsartValues)[number];

// Patient-level SAPV care records (billed to KV, billing_track = 'sgb_v_sapv')
export const sapvLeistungen = pgTable("sapv_leistungen", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "restrict" }),
  sapvVertragId: text("sapv_vertrag_id").references(() => sapvVertraege.id, {
    onDelete: "restrict",
  }),
  serviceDate: date("service_date").notNull(),
  leistungsart: text("leistungsart").notNull(),
  durationMinutes: integer("duration_minutes").notNull().default(0),
  billedCents: integer("billed_cents"),
  leistungsnachweisId: text("leistungsnachweis_id").references(() => leistungsnachweise.id, {
    onDelete: "set null",
  }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type SapvVertrag = typeof sapvVertraege.$inferSelect;
export type NewSapvVertrag = typeof sapvVertraege.$inferInsert;
export type SapvLeistung = typeof sapvLeistungen.$inferSelect;
export type NewSapvLeistung = typeof sapvLeistungen.$inferInsert;
