import { boolean, date, integer, pgTable, text, timestamp, unique } from "drizzle-orm/pg-core";
import { patients } from "./patients.js";
import { pflegevertraege } from "./pflegevertraege.js";
import { tenants } from "./tenants.js";

// §45b SGB XI — Entlastungsbetrag (€125/month for all Pflegegrade 1-5)
// This is NOT an LK — it's a monthly flat-rate Kostenerstattung billed separately from SGB XI LKs.
export const patientEntlastungsbetraege = pgTable(
  "patient_entlastungsbetraege",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "restrict" }),
    pflegevertragId: text("pflegevertrag_id")
      .notNull()
      .references(() => pflegevertraege.id, { onDelete: "restrict" }),
    // First day of the calendar month this budget applies to
    budgetMonth: date("budget_month").notNull(),
    // §45b entitlement: €125/month = 12500 cents
    entitlementCents: integer("entitlement_cents").notNull().default(12500),
    usedCents: integer("used_cents").notNull().default(0),
    // Only §45b-approved providers (Betreuungsdienste, zugelassene Pflegedienste) may claim
    approvedProvider: boolean("approved_provider").notNull().default(false),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    uniquePatientMonth: unique().on(table.tenantId, table.patientId, table.budgetMonth),
  })
);

export type PatientEntlastungsbetrag = typeof patientEntlastungsbetraege.$inferSelect;
export type NewPatientEntlastungsbetrag = typeof patientEntlastungsbetraege.$inferInsert;
