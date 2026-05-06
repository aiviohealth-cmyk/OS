import { pgTable, text, timestamp, boolean, varchar, pgEnum, serial } from "drizzle-orm/pg-core";

export const tenantTypeEnum = pgEnum("tenant_type", ["pending", "demo", "trial", "production"]);

// Tenants (Pflegedienste)
export const tenants = pgTable("tenants", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  tenantNumber: serial("tenant_number").notNull().unique(),
  bundesland: varchar("bundesland", { length: 50 }).notNull(), // NRW, HE, BY, etc.
  ikNummer: varchar("ik_nummer", { length: 20 }), // Institutionskennzeichen (SGB XI)
  active: boolean("active").notNull().default(true),
  type: tenantTypeEnum("type").notNull().default("production"),
  demoExpiresAt: timestamp("demo_expires_at", { withTimezone: true }),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  onboardingCompletedAt: timestamp("onboarding_completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Tenant = typeof tenants.$inferSelect;
export type NewTenant = typeof tenants.$inferInsert;
