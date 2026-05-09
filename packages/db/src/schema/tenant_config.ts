<<<<<<< HEAD
import { pgTable, text, timestamp, varchar, boolean } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tenants } from "./tenants.js";

// Per-tenant configuration for PDF branding and DSGVO annex generation
=======
import { pgTable, text, timestamp, varchar, boolean, integer } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tenants } from "./tenants.js";

// Per-tenant configuration for PDF branding, DSGVO annex, and Self-Service settings
>>>>>>> develop
export const tenantConfig = pgTable("tenant_config", {
  tenantId: text("tenant_id")
    .primaryKey()
    .references(() => tenants.id, { onDelete: "cascade" }),
  logoUrl: text("logo_url"),
  strasseHausnummer: varchar("strasse_hausnummer", { length: 255 }),
  plzOrt: varchar("plz_ort", { length: 100 }),
  telefon: varchar("telefon", { length: 30 }),
  email: varchar("email", { length: 255 }),
  datenschutzbeauftragterName: varchar("datenschutzbeauftragter_name", { length: 200 }),
  datenschutzbeauftragterEmail: varchar("datenschutzbeauftragter_email", { length: 255 }),
<<<<<<< HEAD
  autoSchedulingEnabled: boolean("auto_scheduling_enabled").notNull().default(true),
  selfServiceAvailabilityEnabled: boolean("self_service_availability_enabled")
    .notNull()
    .default(true),
  aktivierteLkIds: text("aktivierte_lk_ids").array().notNull().default(sql`'{}'`),
=======
  // Employee Self-Service settings
  selfServiceEnabled: boolean("self_service_enabled").notNull().default(true),
  availabilityFeatureEnabled: boolean("availability_feature_enabled").notNull().default(true),
  aktivierteLkIds: text("aktivierte_lk_ids").array().notNull().default(sql`'{}'`),
  // Factoring preferences (migration 0042_factoring_preferences)
  defaultPaymentTermType: text("default_payment_term_type"),
  defaultFactoringDays: integer("default_factoring_days"),
>>>>>>> develop
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type TenantConfig = typeof tenantConfig.$inferSelect;
export type NewTenantConfig = typeof tenantConfig.$inferInsert;
