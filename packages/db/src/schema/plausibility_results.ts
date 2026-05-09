import { pgTable, text, timestamp, pgEnum, jsonb } from "drizzle-orm/pg-core";
import { billingClaims } from "./billing_claims.js";

export const plausibilitySeverityEnum = pgEnum("plausibility_severity", [
  "error",
  "warning",
  "info",
]);

export const plausibilityResults = pgTable("plausibility_results", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  claimId: text("claim_id")
    .notNull()
    .references(() => billingClaims.id, { onDelete: "cascade" }),
  ruleId: text("rule_id").notNull(), // e.g., "LK_DOUBLE_DAY", "LK_INCOMPATIBLE_PAIR"
  severity: plausibilitySeverityEnum("severity").notNull(),
  message: text("message").notNull(),
  affectedPositions: jsonb("affected_positions").$type<string[]>(), // Array of billing_position_ids
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  resolvedByUserId: text("resolved_by_user_id"),
  overrideReason: text("override_reason"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type PlausibilityResult = typeof plausibilityResults.$inferSelect;
export type NewPlausibilityResult = typeof plausibilityResults.$inferInsert;
