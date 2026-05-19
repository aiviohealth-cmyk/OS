import { pgTable, text, integer, date, timestamp, unique } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { leistungsnachweise } from "./leistungsnachweise.js";

// §37c SGB V — Außerklinische Intensivpflege (AKI)
// Provider contracts under §132l SGB V — one per Krankenkasse
export const akiVertraege = pgTable(
  "aki_vertraege",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    krankenkasseIk: text("krankenkasse_ik").notNull(),
    krankenkasseName: text("krankenkasse_name").notNull(),
    vertragsnummer: text("vertragsnummer"),
    validFrom: date("valid_from").notNull(),
    validUntil: date("valid_until"),
    stundensatzCents: integer("stundensatz_cents"),
    beatmungInvCents: integer("beatmung_inv_cents"),
    beatmungNivCents: integer("beatmung_niv_cents"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    uniqueVertrag: unique().on(table.tenantId, table.krankenkasseIk, table.validFrom),
  })
);

export const akiLeistungenTypeValues = [
  "beatmung_invasiv",
  "beatmung_niv",
  "tracheostomapflege",
  "sekretmanagement",
  "monitoring",
  "medikamentenmanagement",
  "notfallintervention",
  "grundpflege_aki",
] as const;

export type AkiLeistungsart = (typeof akiLeistungenTypeValues)[number];

// Patient-level AKI care records (billed to Krankenkasse, billing_track = 'sgb_v_aki')
export const akiLeistungen = pgTable("aki_leistungen", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "restrict" }),
  akiVertragId: text("aki_vertrag_id").references(() => akiVertraege.id, {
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

export type AkiVertrag = typeof akiVertraege.$inferSelect;
export type NewAkiVertrag = typeof akiVertraege.$inferInsert;
export type AkiLeistung = typeof akiLeistungen.$inferSelect;
export type NewAkiLeistung = typeof akiLeistungen.$inferInsert;
