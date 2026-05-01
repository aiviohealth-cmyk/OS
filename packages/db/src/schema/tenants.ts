import { pgTable, text, timestamp, boolean, varchar, serial } from "drizzle-orm/pg-core";
import { subscriptionStatusEnum } from "./stripe_subscriptions.js";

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
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Tenant = typeof tenants.$inferSelect;
export type NewTenant = typeof tenants.$inferInsert;
