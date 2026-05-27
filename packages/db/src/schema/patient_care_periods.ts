import { date, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { patients } from "./patients.js";
import { tenants } from "./tenants.js";

// Versorgung-zeiträume für Patienten (SGB XI/V)
export const patientCarePeriods = pgTable("patient_care_periods", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  reasonForInterruption: text("reason_for_interruption"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type PatientCarePeriod = typeof patientCarePeriods.$inferSelect;
export type NewPatientCarePeriod = typeof patientCarePeriods.$inferInsert;
