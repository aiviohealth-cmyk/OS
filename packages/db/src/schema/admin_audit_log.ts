import { jsonb, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { users } from "./users.js";

// Zentraler Admin-Audit-Log für alle Änderungen an Zentralverzeichnissen
// Kein tenant_id, da zentraler Service für alle Mandanten
export const adminAuditLog = pgTable("admin_audit_log", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  // Entity being modified
  entityType: varchar("entity_type", { length: 50 }).notNull(), // 'gkv_directory', 'doctors_directory', 'icd10_codes'
  entityId: text("entity_id").notNull(),
  // Who changed it
  changedByUserId: text("changed_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  changedByAgentId: text("changed_by_agent_id"), // For agent-driven changes
  // Action details
  action: varchar("action", { length: 20 }).notNull(), // 'CREATE', 'UPDATE', 'DELETE'
  oldValues: jsonb("old_values"), // Previous values
  newValues: jsonb("new_values"), // New values
  // IP for audit trail
  ipAddress: varchar("ip_address", { length: 45 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type AdminAuditLog = typeof adminAuditLog.$inferSelect;
export type NewAdminAuditLog = typeof adminAuditLog.$inferInsert;
