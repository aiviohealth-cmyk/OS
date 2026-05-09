import {
  pgTable,
  text,
  integer,
  date,
  timestamp,
  pgEnum,
  numeric,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { invoices } from "./invoices.js";

export const factoringStatusEnum = pgEnum("factoring_status", [
  "assigned",
  "paid_out",
  "returned",
]);

export const factoringAssignments = pgTable("factoring_assignments", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  invoiceId: text("invoice_id")
    .notNull()
    .references(() => invoices.id, { onDelete: "restrict" }),
  providerName: text("provider_name").notNull(),
  assignedAt: timestamp("assigned_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  paymentTermDays: integer("payment_term_days").notNull(),
  feePercent: numeric("fee_percent", { precision: 5, scale: 2 }).notNull(),
  feeCents: integer("fee_cents").notNull(),
  expectedPayoutDate: date("expected_payout_date").notNull(),
  actualPayoutDate: date("actual_payout_date"),
  status: factoringStatusEnum("status").notNull().default("assigned"),
});

export type FactoringAssignment = typeof factoringAssignments.$inferSelect;
export type NewFactoringAssignment = typeof factoringAssignments.$inferInsert;
