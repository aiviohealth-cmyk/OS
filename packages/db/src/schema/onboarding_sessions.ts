import { pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

export const onboardingSessions = pgTable("onboarding_sessions", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tokenJti: text("token_jti").notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  address: text("address").notNull(),
  phone: varchar("phone", { length: 50 }),
  placeId: text("place_id"),
  email: varchar("email", { length: 255 }).notNull(),
  status: text("status").notNull().default("pending"),
  tenantId: text("tenant_id").references(() => tenants.id, {
    onDelete: "set null",
  }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type OnboardingSession = typeof onboardingSessions.$inferSelect;
export type NewOnboardingSession = typeof onboardingSessions.$inferInsert;
