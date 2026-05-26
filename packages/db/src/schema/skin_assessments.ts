import {
  pgTable,
  uuid,
  text,
  timestamp,
  date,
  jsonb,
  boolean,
  pgEnum,
  varchar,
  integer,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { staff } from "./staff.js";
import { patientAssessments } from "./patient_assessments.js";

export const skinStatusEnum = pgEnum("skin_status", [
  "ok",
  "redness",
  "lesion",
  "decubitus_1",
  "decubitus_2",
  "decubitus_3",
  "decubitus_4",
]);

export type SkinStatus =
  | "ok"
  | "redness"
  | "lesion"
  | "decubitus_1"
  | "decubitus_2"
  | "decubitus_3"
  | "decubitus_4";

export const skinAssessmentRegions =
  jsonb("regions").$type<
    Array<{
      region: string;
      status: SkinStatus;
      notes?: string | null;
    }>
  >();

export const skinAssessments = pgTable("skin_assessments", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: varchar("client_id", { length: 36 })
    .notNull()
    .references(() => patientAssessments.id, { onDelete: "cascade" }),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  assessmentDate: date("assessment_date").notNull(),
  regions: skinAssessmentRegions,
  riskFactors: jsonb("risk_factors").$type<Record<string, unknown>>(),
  createdBy: text("created_by")
    .notNull()
    .references(() => staff.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type SkinAssessment = typeof skinAssessments.$inferSelect;
export type NewSkinAssessment = typeof skinAssessments.$inferInsert;

export const skinPhotos = pgTable("skin_photos", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: varchar("client_id", { length: 36 })
    .notNull()
    .references(() => patientAssessments.id, { onDelete: "cascade" }),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  skinAssessmentId: uuid("skin_assessment_id").references(() => skinAssessments.id, {
    onDelete: "cascade",
  }),
  photoUrl: text("photo_url").notNull(),
  takenAt: timestamp("taken_at", { withTimezone: true }).notNull(),
  consentConfirmed: boolean("consent_confirmed").notNull().default(false),
  consentType: text("consent_type"),
  takenBy: text("taken_by").references(() => staff.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type SkinPhoto = typeof skinPhotos.$inferSelect;
export type NewSkinPhoto = typeof skinPhotos.$inferInsert;

export const caregiverEducation = pgTable("caregiver_education", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: varchar("client_id", { length: 36 })
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  educationDate: date("education_date").notNull(),
  topic: text("topic").notNull(),
  attendee: text("attendee").notNull(),
  comprehensionConfirmed: boolean("comprehension_confirmed").notNull().default(false),
  educatedBy: text("educated_by").references(() => staff.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CaregiverEducation = typeof caregiverEducation.$inferSelect;
export type NewCaregiverEducation = typeof caregiverEducation.$inferInsert;
