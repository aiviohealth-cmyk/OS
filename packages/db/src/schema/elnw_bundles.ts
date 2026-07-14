import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { billingPeriods } from "./billing_periods.js";
import { tenants } from "./tenants.js";

export const elnwBundles = pgTable("elnw_bundles", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  billingPeriodId: text("billing_period_id")
    .notNull()
    .references(() => billingPeriods.id, { onDelete: "restrict" }),
  leistungserbringerIk: text("leistungserbringer_ik").notNull(),
  kostentraegerIk: text("kostentraeger_ik").notNull(),
  fileName: text("file_name").notNull(),
  containerXml: text("container_xml").notNull(),
  edifactContent: text("edifact_content").notNull(),
  elnwDocumentCount: integer("elnw_document_count").notNull().default(0),
  checksumSha256: text("checksum_sha256").notNull(),
  fileSizeBytes: integer("file_size_bytes").notNull().default(0),
  submissionCount: integer("submission_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ElnwBundle = typeof elnwBundles.$inferSelect;
export type NewElnwBundle = typeof elnwBundles.$inferInsert;
