import { pgTable, text, varchar, jsonb, timestamp } from "drizzle-orm/pg-core";

export const tenantGroups = pgTable("tenant_groups", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  name: varchar("name", { length: 255 }).notNull(),
  holdingName: varchar("holding_name", { length: 255 }),
  holdingAddress: jsonb("holding_address").$type<{
    street?: string;
    city?: string;
    postalCode?: string;
    country?: string;
    [key: string]: unknown;
  }>(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type TenantGroup = typeof tenantGroups.$inferSelect;
export type NewTenantGroup = typeof tenantGroups.$inferInsert;
