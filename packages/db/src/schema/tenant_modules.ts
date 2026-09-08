import { pgTable, text, timestamp, uuid, index, pgEnum } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { users } from "./users.js";

export const tenant_modules = pgTable(
  "tenant_modules",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    moduleKey: text("module_key").notNull(), // e.g., 'voice-agent', 'billing-module'
    activatedAt: timestamp("activated_at", { withTimezone: true }).notNull().defaultNow(),
    activatedBy: uuid("activated_by")
      .notNull()
      .references(() => users.id),
    expiresAt: timestamp("expires_at", { withTimezone: true }), // Optional expiry
  },
  (table) => {
    return {
      tenantModuleIdx: index("tenant_modules_tenant_module_idx").on(
        table.tenantId,
        table.moduleKey
      ),
    };
  }
);

export type TenantModule = typeof tenant_modules.$inferSelect;
export type NewTenantModule = typeof tenant_modules.$inferInsert;
