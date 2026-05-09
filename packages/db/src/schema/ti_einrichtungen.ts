import {
  pgTable,
  text,
  timestamp,
  varchar,
  boolean,
  pgEnum,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

export const tiOnboardingStatusEnum = pgEnum("ti_onboarding_status", [
  "not_started",
  "smcb_beantragt", // SMC-B application submitted to D-Trust/medisign
  "smcb_erteilt", // SMC-B issued, awaiting activation
  "ti_aktiv", // Fully TI-active (SMC-B + KIM operational)
  "suspended", // Temporarily suspended
]);

// TI-Status pro Einrichtung (Mandant) — tracks SMC-B + KIM readiness
export const tiEinrichtungen = pgTable("ti_einrichtungen", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .unique()
    .references(() => tenants.id, { onDelete: "cascade" }),

  // SMC-B details
  onboardingStatus: tiOnboardingStatusEnum("onboarding_status")
    .notNull()
    .default("not_started"),
  smcbInhaber: varchar("smcb_inhaber", { length: 255 }),
  smcbIkNummer: varchar("smcb_ik_nummer", { length: 9 }),
  smcbAusstellerAnbieter: varchar("smcb_aussteller_anbieter", { length: 50 }),
  smcbAusgestelltAm: timestamp("smcb_ausgestellt_am", { withTimezone: true }),
  smcbGueltigBis: timestamp("smcb_gueltig_bis", { withTimezone: true }),

  // KIM address (assigned after SMC-B issued)
  kimAdresse: varchar("kim_adresse", { length: 255 }),
  kimAdresseAktiviertAm: timestamp("kim_adresse_aktiviert_am", {
    withTimezone: true,
  }),

  // TI-Gateway integration (partner set after GRAAAAAA-693 resolves)
  gatewayPartner: varchar("gateway_partner", { length: 100 }),
  gatewayKonfiguriert: boolean("gateway_konfiguriert").notNull().default(false),
  gatewayKonfiguriertAm: timestamp("gateway_konfiguriert_am", {
    withTimezone: true,
  }),

  // VZD registration state
  vzdRegistriert: boolean("vzd_registriert").notNull().default(false),
  vzdRegistriertAm: timestamp("vzd_registriert_am", { withTimezone: true }),

  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type TiEinrichtung = typeof tiEinrichtungen.$inferSelect;
export type NewTiEinrichtung = typeof tiEinrichtungen.$inferInsert;
