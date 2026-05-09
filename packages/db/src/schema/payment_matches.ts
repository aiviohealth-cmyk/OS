import {
  pgTable,
  text,
  integer,
  timestamp,
  pgEnum,
  real,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { payments } from "./payments.js";
import { invoices } from "./invoices.js";

export const matchTypeEnum = pgEnum("match_type", ["automatic", "manual"]);

export const paymentMatches = pgTable("payment_matches", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  paymentId: text("payment_id")
    .notNull()
    .references(() => payments.id, { onDelete: "cascade" }),
  invoiceId: text("invoice_id")
    .notNull()
    .references(() => invoices.id, { onDelete: "cascade" }),
  matchedCents: integer("matched_cents").notNull(),
  matchType: matchTypeEnum("match_type").notNull(),
  confidence: real("confidence"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  createdByUserId: text("created_by_user_id"),
});

export type PaymentMatch = typeof paymentMatches.$inferSelect;
export type NewPaymentMatch = typeof paymentMatches.$inferInsert;
