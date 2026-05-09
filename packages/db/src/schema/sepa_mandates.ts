import { pgTable, text, timestamp, pgEnum, varchar } from "drizzle-orm/pg-core";
import { onboardingSessions } from "./onboarding_sessions.js";

export const sepaMandateStatusEnum = pgEnum("sepa_mandate_status", [
  "pending",
  "confirmed",
  "cancelled",
  "failed",
]);

export const sepaMandates = pgTable("sepa_mandates", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  sessionId: text("session_id")
    .notNull()
    .references(() => onboardingSessions.id, { onDelete: "cascade" }),
  stripeSetupIntentId: text("stripe_setup_intent_id").notNull().unique(),
  stripeCustomerId: text("stripe_customer_id").notNull(),
  stripeMandateId: text("stripe_mandate_id"),
  stripePaymentMethodId: text("stripe_payment_method_id"),
  status: sepaMandateStatusEnum("status").notNull().default("pending"),
  ibanLast4: varchar("iban_last4", { length: 4 }),
  accountHolderName: varchar("account_holder_name", { length: 255 }),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  failedAt: timestamp("failed_at", { withTimezone: true }),
  cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  cancellationReason: text("cancellation_reason"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type SepaMandate = typeof sepaMandates.$inferSelect;
export type NewSepaMandate = typeof sepaMandates.$inferInsert;
