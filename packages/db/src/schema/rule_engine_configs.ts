import {
  pgTable,
  text,
  timestamp,
  boolean,
  jsonb,
  unique,
} from "drizzle-orm/pg-core";

export const ruleEngineConfigs = pgTable(
  "rule_engine_configs",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    bundesland: text("bundesland").notNull(), // NRW, HE, BY, etc.
    version: text("version").notNull(), // semver: 1.0.0
    effectiveFrom: timestamp("effective_from", {
      withTimezone: true,
    }).notNull(),
    rules: jsonb("rules").notNull().$type<Record<string, unknown>>(), // Complete rule configuration
    isActive: boolean("is_active").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    uniquePerVersion: unique().on(table.bundesland, table.version),
  }),
);

export type RuleEngineConfig = typeof ruleEngineConfigs.$inferSelect;
export type NewRuleEngineConfig = typeof ruleEngineConfigs.$inferInsert;
