import {
  pgTable,
  text,
  timestamp,
  boolean,
  varchar,
} from "drizzle-orm/pg-core";

// Tenants (Pflegedienste)
export const tenants = pgTable("tenants", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  bundesland: varchar("bundesland", { length: 50 }).notNull(), // NRW, HE, BY, etc.
  ikNummer: varchar("ik_nummer", { length: 20 }), // Institutionskennzeichen (SGB XI)
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Tenant = typeof tenants.$inferSelect;
export type NewTenant = typeof tenants.$inferInsert;
