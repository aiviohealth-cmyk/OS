import { pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";

/**
 * TTL-based storage for OAuth pending registrations.
 * No foreign keys to tenants/users - these are transient records
 * that expire after onboarding timeout (default 24h).
 */
export const pending_registrations = pgTable("pending_registrations", {
  id: text("id").primaryKey(), // UUID generated per registration
  email: text("email").notNull(),
  provider: text("provider").notNull(), // 'google' | 'microsoft' | 'apple'
  providerSubject: text("provider_subject").notNull(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  moduleLink: text("module_link"), // For billing differentiation
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type PendingRegistration = typeof pending_registrations.$inferSelect;
export type NewPendingRegistration = typeof pending_registrations.$inferInsert;
