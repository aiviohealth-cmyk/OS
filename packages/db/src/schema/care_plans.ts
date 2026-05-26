import { pgTable, text, timestamp, date, pgEnum } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { sisAssessments } from "./sis_assessments.js";
import { users } from "./users.js";
import { estimates } from "./estimates.js";
import { hkpVerordnungen } from "./hkp_verordnungen.js";
import { planSourceEnum } from "./enums/plan_source.enum.js";

export const carePlanStatusEnum = pgEnum("care_plan_status", ["ACTIVE", "EXPIRED", "SUPERSEDED"]);
export const lpStatusEnum = pgEnum("lp_status", ["draft", "approved"]);

// Maßnahmenpläne
export const carePlans = pgTable("care_plans", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  sisId: text("sis_id").references(() => sisAssessments.id, {
    onDelete: "restrict",
  }),
  hkpVerordnungId: text("hkp_verordnung_id").references(() => hkpVerordnungen.id, {
    onDelete: "restrict",
  }),
  pflegevertragId: text("pflegevertrag_id"),
  kostenvoranschlagId: text("kostenvoranschlag_id"),
  manualReason: text("manual_reason"),
  validFrom: date("valid_from").notNull(),
  validTo: date("valid_to"),
  status: carePlanStatusEnum("status").notNull().default("ACTIVE"),
  createdBy: text("created_by")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  // Freigabe-Status (Entwurf vs. Freigegeben)
  lpStatus: text("lp_status").notNull().default("draft"),
  approvedByUserId: text("approved_by_user_id").references(() => users.id),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  freigabeNote: text("freigabe_note"),
  linkedEstimateId: text("linked_estimate_id").references(() => estimates.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  planSource: planSourceEnum("plan_source").notNull().default("sis"),
});

export type CarePlan = typeof carePlans.$inferSelect;
export type NewCarePlan = typeof carePlans.$inferInsert;
