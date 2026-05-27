import { date, jsonb, numeric, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { patients } from "./patients.js";
import { staff } from "./staff.js";
import { tenants } from "./tenants.js";

const patientAssessmentTypeEnum = pgEnum("patient_assessment_type", [
  "barthel",
  "nrs",
  "braden",
  "sturzrisiko",
  "bmi",
  "mini_cog",
]);

export type PatientAssessmentType =
  | "barthel"
  | "nrs"
  | "braden"
  | "sturzrisiko"
  | "bmi"
  | "mini_cog";

export const patientAssessments = pgTable("patient_assessments", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  assessmentType: patientAssessmentTypeEnum("assessment_type").notNull(),
  assessmentDatum: date("assessment_datum").notNull().default("CURRENT_DATE"),
  scoreTotal: numeric("score_total", { precision: 5, scale: 2 }).notNull(),
  scoresDetail: jsonb("scores_detail").$type<Record<string, unknown>>().notNull().default({}),
  bewertetVon: text("bewertet_von").references(() => staff.id, {
    onDelete: "set null",
  }),
  notizen: text("notizen"),
  intervalDays: numeric("interval_days", { precision: 5 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type PatientAssessment = typeof patientAssessments.$inferSelect;
export type NewPatientAssessment = typeof patientAssessments.$inferInsert;
