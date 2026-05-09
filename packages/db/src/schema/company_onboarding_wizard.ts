import { pgTable, text, timestamp, jsonb } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

// Stores Stage-2 wizard progress per tenant.
// One row per tenant; upserted on each PUT /onboarding/stage2 call.
export const companyOnboardingWizard = pgTable("company_onboarding_wizard", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .unique()
    .references(() => tenants.id, { onDelete: "cascade" }),

  // HKP-Nummer (Heilmittelkennzeichen-Praxis-Nummer, IK-System)
  hkpNumber: text("hkp_number"),

  // IK-Kennzeichen (Institutionskennzeichen, 9-digit)
  institutionskennzeichen: text("institutionskennzeichen"),

  // Bank details: { iban, bic, accountHolder, bankName }
  bankDetails: jsonb("bank_details"),

  // Staff list: [{ firstName, lastName, role, email, phone }]
  staff: jsonb("staff"),

  // QM settings: { system, certificationStatus, lastAuditDate, nextAuditDate }
  qmSettings: jsonb("qm_settings"),

  // Tracks which wizard steps have been filled (e.g. ["hkp","ik","bank","staff","qm"])
  completedSteps: jsonb("completed_steps").$type<string[]>().default([]),

  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type CompanyOnboardingWizard =
  typeof companyOnboardingWizard.$inferSelect;
export type NewCompanyOnboardingWizard =
  typeof companyOnboardingWizard.$inferInsert;
