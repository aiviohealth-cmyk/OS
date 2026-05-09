import { pgTable, text, timestamp, date, jsonb } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { staff } from "./staff.js";

// SIS – Strukturierte Informationssammlung
export const sisAssessments = pgTable("sis_assessments", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  assessmentDate: date("assessment_date").notNull(),
  // Thematic fields for structured assessment
  thematicField1: jsonb("thematic_field_1").$type<Record<string, unknown>>(),
  thematicField2: jsonb("thematic_field_2").$type<Record<string, unknown>>(),
  thematicField3: jsonb("thematic_field_3").$type<Record<string, unknown>>(),
  thematicField4: jsonb("thematic_field_4").$type<Record<string, unknown>>(),
  thematicField5: jsonb("thematic_field_5").$type<Record<string, unknown>>(),
  thematicField6: jsonb("thematic_field_6").$type<Record<string, unknown>>(),
  // Risk assessment
  individualRisk: jsonb("individual_risk").$type<Record<string, unknown>>(),
  mainProblem: text("main_problem"),
  createdBy: text("created_by")
    .notNull()
    .references(() => staff.id, { onDelete: "restrict" }),
  validatedBy: text("validated_by").references(() => staff.id, {
    onDelete: "restrict",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type SisAssessment = typeof sisAssessments.$inferSelect;
export type NewSisAssessment = typeof sisAssessments.$inferInsert;
