import {
  pgTable,
  text,
  integer,
  date,
  timestamp,
  pgEnum,
  unique,
  varchar,
  jsonb,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { billingClaims } from "./billing_claims.js";
import { tenantGroups } from "./tenant_groups.js";

export const invoiceStatusEnum = pgEnum("invoice_status", [
  "open",
  "partial",
  "paid",
  "overdue",
  "written_off",
  "factored",
]);

export const invoices = pgTable(
  "invoices",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    claimId: text("claim_id").references(() => billingClaims.id, {
      onDelete: "restrict",
    }),
    invoiceNumber: text("invoice_number").notNull(),
    invoiceDate: date("invoice_date").notNull(),
    dueDateDays: integer("due_date_days").notNull(),
    totalCents: integer("total_cents").notNull(),
    paidCents: integer("paid_cents").notNull().default(0),
    status: invoiceStatusEnum("status").notNull().default("open"),
    // factoringAssignmentId FK added after factoring_assignments table is created (circular ref)
    factoringAssignmentId: text("factoring_assignment_id"),
    invoiceTarget: varchar("invoice_target", { length: 10 })
      .notNull()
      .default("single"),
    groupId: text("group_id").references(() => tenantGroups.id, {
      onDelete: "set null",
    }),
    billedToAddress: jsonb("billed_to_address").$type<{
      name?: string;
      street?: string;
      city?: string;
      postalCode?: string;
      country?: string;
      [key: string]: unknown;
    }>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    uniqueInvoiceNumberPerTenant: unique().on(
      table.tenantId,
      table.invoiceNumber,
    ),
  }),
);

export type Invoice = typeof invoices.$inferSelect;
export type NewInvoice = typeof invoices.$inferInsert;
