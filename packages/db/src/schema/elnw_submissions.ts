import { pgTable, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { billingPeriods } from "./billing_periods.js";
import { billingClaims } from "./billing_claims.js";

export const elnwSubmissionStatusEnum = pgEnum("elnw_submission_status", [
  "pending",
  "accepted",
  "rejected",
  "timeout",
]);

export const elnwSubmissions = pgTable("elnw_submissions", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  billingPeriodId: text("billing_period_id")
    .notNull()
    .references(() => billingPeriods.id, { onDelete: "restrict" }),
  claimId: text("claim_id")
    .notNull()
    .references(() => billingClaims.id, { onDelete: "restrict" }),
  clearinghouse: text("clearinghouse").notNull(),
  submittedAt: timestamp("submitted_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  status: elnwSubmissionStatusEnum("status").notNull().default("pending"),
  referenceId: text("reference_id"),
  xmlPayload: text("xml_payload").notNull(),
  responsePayload: text("response_payload"),
  errorMessage: text("error_message"),
});

export type ElnwSubmission = typeof elnwSubmissions.$inferSelect;
export type NewElnwSubmission = typeof elnwSubmissions.$inferInsert;
