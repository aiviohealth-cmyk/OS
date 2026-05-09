import { pgTable, text, timestamp, varchar, pgEnum } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

export const smcbAntragStatusEnum = pgEnum("smcb_antrag_status", [
  "entwurf",
  "eingereicht",
  "in_bearbeitung",
  "genehmigt",
  "abgelehnt",
  "storniert",
]);

export const smcbAntragAnbieterEnum = pgEnum("smcb_antrag_anbieter", [
  "d_trust",
  "medisign",
]);

// SMC-B application tracking — one record per application attempt per tenant
export const tiSmcbAntraege = pgTable("ti_smcb_antraege", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),

  anbieter: smcbAntragAnbieterEnum("anbieter").notNull(),
  status: smcbAntragStatusEnum("status").notNull().default("entwurf"),

  // Antragsteller info
  einrichtungsname: varchar("einrichtungsname", { length: 255 }).notNull(),
  ikNummer: varchar("ik_nummer", { length: 9 }).notNull(),
  ansprechpartnerName: varchar("ansprechpartner_name", { length: 200 }),
  ansprechpartnerEmail: varchar("ansprechpartner_email", { length: 255 }),
  ansprechpartnerTelefon: varchar("ansprechpartner_telefon", { length: 30 }),

  // Tracking
  referenzNummer: varchar("referenz_nummer", { length: 100 }),
  eingereichtAm: timestamp("eingereicht_am", { withTimezone: true }),
  bescheidAm: timestamp("bescheid_am", { withTimezone: true }),
  ablehnungsgrund: text("ablehnungsgrund"),
  notizen: text("notizen"),

  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type TiSmcbAntrag = typeof tiSmcbAntraege.$inferSelect;
export type NewTiSmcbAntrag = typeof tiSmcbAntraege.$inferInsert;
