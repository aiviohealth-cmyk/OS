import { pgTable, text, timestamp, integer, unique } from "drizzle-orm/pg-core";
import { leistungskomplexe } from "./leistungskomplexe.js";
import { tenants } from "./tenants.js";

export const tenantLeistungskomplexOverrides = pgTable(
  "tenant_leistungskomplex_overrides",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    lkId: text("lk_id")
      .notNull()
      .references(() => leistungskomplexe.id, { onDelete: "cascade" }),
    customTimeMinutes: integer("custom_time_minutes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    uniquePerTenantLk: unique().on(table.tenantId, table.lkId),
  })
);

export type TenantLeistungskomplexOverride = typeof tenantLeistungskomplexOverrides.$inferSelect;
export type NewTenantLeistungskomplexOverride = typeof tenantLeistungskomplexOverrides.$inferInsert;
