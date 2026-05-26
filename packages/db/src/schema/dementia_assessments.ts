import { date, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { patients } from "./patients.js";
import { staff } from "./staff.js";
import { tenants } from "./tenants.js";

export const dementiaAssessments = pgTable("dementia_assessments", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  clientId: text("client_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  assessmentDate: date("assessment_date").notNull(),
  miniCogScore: integer("mini_cog_score"),
  mmstScore: integer("mmst_score"),
  assessorId: text("assessor_id")
    .notNull()
    .references(() => staff.id, { onDelete: "restrict" }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export type DementiaAssessment = typeof dementiaAssessments.$inferSelect;
export type NewDementiaAssessment = typeof dementiaAssessments.$inferInsert;
