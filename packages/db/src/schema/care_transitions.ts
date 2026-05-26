import {
  boolean,
  date,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { patients } from "./patients.js";
import { tenants } from "./tenants.js";

export const careTransitionSourceTypeEnum = pgEnum("care_transition_source_type", [
  "hospital",
  "other_service",
  "self_care",
]);

export const careTransitionTargetTypeEnum = pgEnum("care_transition_target_type", [
  "home_care",
  "assisted_living",
  "nursing_home",
]);

export const careTransitionStatusEnum = pgEnum("care_transition_status", [
  "planned",
  "in_progress",
  "completed",
  "cancelled",
]);

export const careTransitions = pgTable("care_transitions", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  clientId: text("client_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  sourceType: careTransitionSourceTypeEnum("source_type").notNull(),
  sourceName: text("source_name"),
  sourceContactName: text("source_contact_name"),
  sourceContactPhone: varchar("source_contact_phone", { length: 20 }),
  sourceContactEmail: varchar("source_contact_email", { length: 255 }),
  targetType: careTransitionTargetTypeEnum("target_type").notNull().default("home_care"),
  transitionDate: date("transition_date").notNull(),
  status: careTransitionStatusEnum("status").notNull().default("planned"),
  reassessment48hRequired: boolean("reassessment_48h_required").notNull().default(false),
  reassessment48hCompleted: boolean("reassessment_48h_completed").notNull().default(false),
  reassessment48hDeadline: timestamp("reassessment_48h_deadline", {
    withTimezone: true,
  }),
  prescriptionId: text("prescription_id"),
  notes: text("notes"),
  dischargeSummary: jsonb("discharge_summary"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export type CareTransition = typeof careTransitions.$inferSelect;
export type NewCareTransition = typeof careTransitions.$inferInsert;
