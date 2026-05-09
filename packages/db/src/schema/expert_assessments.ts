import {
  pgTable,
  pgEnum,
  text,
  timestamp,
  date,
  jsonb,
  numeric,
  varchar,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { staff } from "./staff.js";

export const expertStandardTypeEnum = pgEnum("expert_standard_type", [
  "DEKUBITUS",
  "STURZ",
  "ERNAEHRUNG",
  "SCHMERZ",
  "KONTINENZ",
  "WUNDEN",
]);

export const riskLevelEnum = pgEnum("risk_level", ["LOW", "MEDIUM", "HIGH"]);

export type ExpertStandardType =
  | "DEKUBITUS"
  | "STURZ"
  | "ERNAEHRUNG"
  | "SCHMERZ"
  | "KONTINENZ"
  | "WUNDEN";
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";

export const expertAssessments = pgTable("expert_assessments", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  standardType: expertStandardTypeEnum("standard_type").notNull(),
  assessmentDate: date("assessment_date").notNull(),
  data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
  score: numeric("score", { precision: 5, scale: 2 }),
  riskLevel: riskLevelEnum("risk_level"),
  createdBy: text("created_by")
    .notNull()
    .references(() => staff.id, { onDelete: "restrict" }),
  reviewedBy: text("reviewed_by").references(() => staff.id, {
    onDelete: "set null",
  }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  clientId: varchar("client_id", { length: 36 }).unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type ExpertAssessment = typeof expertAssessments.$inferSelect;
export type NewExpertAssessment = typeof expertAssessments.$inferInsert;
