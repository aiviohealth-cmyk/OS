import {
  pgTable,
  text,
  integer,
  timestamp,
  pgEnum,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { invoices } from "./invoices.js";

export const dunningStageEnum = pgEnum("dunning_stage", [
  "overdue",
  "mahnung_1",
  "mahnung_2",
  "inkasso",
  "abgeschrieben",
]);

export const dunningCases = pgTable(
  "dunning_cases",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    invoiceId: text("invoice_id")
      .notNull()
      .references(() => invoices.id, { onDelete: "cascade" }),
    stage: dunningStageEnum("stage").notNull().default("overdue"),
    daysOverdue: integer("days_overdue").notNull().default(0),
    totalOpenCents: integer("total_open_cents").notNull().default(0),
    lastEscalatedAt: timestamp("last_escalated_at", { withTimezone: true }),
    nextActionAt: timestamp("next_action_at", { withTimezone: true }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("dunning_cases_tenant_idx").on(t.tenantId),
    index("dunning_cases_invoice_idx").on(t.invoiceId),
    index("dunning_cases_stage_idx").on(t.tenantId, t.stage),
  ],
);

export const dunningEvents = pgTable(
  "dunning_events",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    caseId: text("case_id")
      .notNull()
      .references(() => dunningCases.id, { onDelete: "cascade" }),
    tenantId: text("tenant_id").notNull(),
    eventType: text("event_type").notNull(),
    fromStage: dunningStageEnum("from_stage"),
    toStage: dunningStageEnum("to_stage"),
    triggeredBy: text("triggered_by").default("system"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("dunning_events_case_idx").on(t.caseId)],
);
