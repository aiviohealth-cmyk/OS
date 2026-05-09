import {
  pgTable,
  text,
  integer,
  date,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { bankAccounts } from "./bank_accounts.js";

export const bankTransactions = pgTable(
  "bank_transactions",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    bankAccountId: text("bank_account_id")
      .notNull()
      .references(() => bankAccounts.id, { onDelete: "cascade" }),
    externalTransactionId: text("external_transaction_id").notNull(),
    valueDate: date("value_date").notNull(),
    bookingDate: date("booking_date").notNull(),
    // positive = incoming, negative = outgoing
    amountCents: integer("amount_cents").notNull(),
    purpose: text("purpose"),
    counterpartyName: text("counterparty_name"),
    counterpartyIban: text("counterparty_iban"),
    importedAt: timestamp("imported_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    uniqueExternalPerAccount: unique().on(
      table.bankAccountId,
      table.externalTransactionId,
    ),
  }),
);

export type BankTransaction = typeof bankTransactions.$inferSelect;
export type NewBankTransaction = typeof bankTransactions.$inferInsert;
