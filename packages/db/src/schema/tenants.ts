import {
  boolean,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { subscriptionStatusEnum } from "./stripe_subscriptions.js";
import { holdings } from "./holdings.js";

export const tiGatewayProviderEnum = pgEnum("ti_gateway_provider", [
  "rise",
  "famedly",
  "akquinet",
  "eigener",
]);

// Tenants (Pflegedienste)
export const tenants = pgTable("tenants", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  bundesland: varchar("bundesland", { length: 50 }).notNull(), // NRW, HE, BY, etc.
  ikNummer: varchar("ik_nummer", { length: 20 }), // Institutionskennzeichen (SGB XI)
  tenantNumber: serial("tenant_number").unique().notNull(),
  active: boolean("active").notNull().default(true),
  // Stripe EU subscription fields
  stripeCustomerId: text("stripe_customer_id").unique(),
  stripeSubscriptionId: text("stripe_subscription_id").unique(),
  subscriptionStatus: subscriptionStatusEnum("subscription_status"),
  trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
  currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
  gracePeriodEnd: timestamp("grace_period_end", { withTimezone: true }),
  holdingId: text("holding_id").references(() => holdings.id, {
    onDelete: "set null",
  }),
  billingInvoiceTarget: varchar("billing_invoice_target", { length: 10 }).notNull().default("self"),
  doctorSyncNotificationDismissedAt: timestamp("doctor_sync_notification_dismissed_at", {
    withTimezone: true,
  }),
  // TI connectivity fields (GRAAAAAA-12298)
  kimAddress: varchar("kim_address", { length: 255 }),
  tiGatewayProvider: tiGatewayProviderEnum("ti_gateway_provider"),
  smcbCardId: varchar("smcb_card_id", { length: 255 }),
  approvedKassen: jsonb("approved_kassen").$type<string[]>().default([]),
  billingAgencyName: varchar("billing_agency_name", { length: 255 }),
  billingAgencyIk: varchar("billing_agency_ik", { length: 9 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Tenant = typeof tenants.$inferSelect;
export type NewTenant = typeof tenants.$inferInsert;
