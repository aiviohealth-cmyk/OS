import { sql } from "drizzle-orm";
import { boolean, integer, jsonb, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { privatleistungen } from "./privatleistungen.js";
import { tenants } from "./tenants.js";

// Per-tenant configuration for PDF branding, DSGVO annex, and Self-Service settings
export const tenantConfig = pgTable("tenant_config", {
  tenantId: text("tenant_id")
    .primaryKey()
    .references(() => tenants.id, { onDelete: "cascade" }),
  logoUrl: text("logo_url"),
  strasseHausnummer: varchar("strasse_hausnummer", { length: 255 }),
  plzOrt: varchar("plz_ort", { length: 100 }),
  telefon: varchar("telefon", { length: 30 }),
  email: varchar("email", { length: 255 }),
  datenschutzbeauftragterName: varchar("datenschutzbeauftragter_name", {
    length: 200,
  }),
  datenschutzbeauftragterEmail: varchar("datenschutzbeauftragter_email", {
    length: 255,
  }),
  // Employee Self-Service settings
  selfServiceEnabled: boolean("self_service_enabled").notNull().default(true),
  availabilityFeatureEnabled: boolean("availability_feature_enabled").notNull().default(true),
  aktivierteLkIds: text("aktivierte_lk_ids").array().notNull().default(sql`'{}'`),
  // Factoring preferences (migration 0042_factoring_preferences)
  defaultPaymentTermType: text("default_payment_term_type"),
  defaultFactoringDays: integer("default_factoring_days"),
  agentsEnabled: jsonb("agents_enabled").notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  leistungsgrundlagen: text("leistungsgrundlagen")
    .array()
    .notNull()
    .default(sql`ARRAY[sgb_xi, sgb_v]::text[]`),
});

export type TenantConfig = typeof tenantConfig.$inferSelect;
export type NewTenantConfig = typeof tenantConfig.$inferInsert;
