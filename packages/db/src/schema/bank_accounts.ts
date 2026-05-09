import { pgTable, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

export const bankAccountStatusEnum = pgEnum("bank_account_status", [
  "active",
  "disconnected",
  "error",
]);

export const bankAccounts = pgTable("bank_accounts", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  providerName: text("provider_name").notNull(),
  externalAccountId: text("external_account_id").notNull(),
  iban: text("iban").notNull(),
  bic: text("bic"),
  accountName: text("account_name").notNull(),
  lastSyncAt: timestamp("last_sync_at", { withTimezone: true }),
  status: bankAccountStatusEnum("status").notNull().default("active"),
  accessTokenEncrypted: text("access_token_encrypted").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type BankAccount = typeof bankAccounts.$inferSelect;
export type NewBankAccount = typeof bankAccounts.$inferInsert;
