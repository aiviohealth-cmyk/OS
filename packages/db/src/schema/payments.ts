import {
  pgTable,
  text,
  integer,
  date,
  timestamp,
  pgEnum,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { bankTransactions } from "./bank_transactions.js";

export const paymentSourceEnum = pgEnum("payment_source", [
  "manual",
  "open_banking",
]);

export const paymentMatchStatusEnum = pgEnum("payment_match_status", [
  "unmatched",
  "matched",
  "partial",
]);

export const payments = pgTable("payments", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  source: paymentSourceEnum("source").notNull(),
  bankTransactionId: text("bank_transaction_id").references(
    () => bankTransactions.id,
    {
      onDelete: "set null",
    },
  ),
  amountCents: integer("amount_cents").notNull(),
  paymentDate: date("payment_date").notNull(),
  senderName: text("sender_name"),
  senderIban: text("sender_iban"),
  purpose: text("purpose"),
  matchStatus: paymentMatchStatusEnum("match_status")
    .notNull()
    .default("unmatched"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;
