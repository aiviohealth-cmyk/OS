import { pgTable, text, timestamp, jsonb } from "drizzle-orm/pg-core";
import { patients } from "./patients.js";
import { staff } from "./staff.js";
import { tenants } from "./tenants.js";

export const dementiaProfiles = pgTable("dementia_profiles", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  clientId: text("client_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  cognitiveScore: text("cognitive_score"),
  assessmentDate: timestamp("assessment_date", { withTimezone: true }),
  assessedBy: text("assessed_by")
    .notNull()
    .references(() => staff.id, { onDelete: "restrict" }),
  biographyData: jsonb("biography_data"),
  interventions: jsonb("interventions"),
  nextAssessmentDate: timestamp("next_assessment_date", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type DementiaProfile = typeof dementiaProfiles.$inferSelect;
export type NewDementiaProfile = typeof dementiaProfiles.$inferInsert;
