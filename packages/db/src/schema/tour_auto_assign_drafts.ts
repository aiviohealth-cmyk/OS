import {
  pgTable,
  text,
  timestamp,
  date,
  jsonb,
  numeric,
  index,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

// Proposed assignment for a single visit within an auto-assign draft
export type AutoAssignProposal = {
  visitId: string;
  tourId: string;
  staffId: string;
  sortOrder: number;
  travelTimeFromPrevMinutes: number;
};

export const tourAutoAssignDrafts = pgTable(
  "tour_auto_assign_drafts",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    // JSON array of AutoAssignProposal
    assignments: jsonb("assignments")
      .$type<AutoAssignProposal[]>()
      .notNull()
      .default([]),
    // Visit IDs that could not be assigned due to missing tours or qualification constraints
    unassignableVisitIds: jsonb("unassignable_visit_ids")
      .$type<string[]>()
      .notNull()
      .default([]),
    // Estimated Deckungsbeitrag improvement (revenue minus travel costs)
    expectedDeckungsbeitragDelta: numeric("expected_deckungsbeitrag_delta", {
      precision: 10,
      scale: 2,
    }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("tour_auto_assign_drafts_tenant_idx").on(
      table.tenantId,
      table.createdAt,
    ),
  ],
);

export type TourAutoAssignDraft = typeof tourAutoAssignDrafts.$inferSelect;
export type NewTourAutoAssignDraft = typeof tourAutoAssignDrafts.$inferInsert;
