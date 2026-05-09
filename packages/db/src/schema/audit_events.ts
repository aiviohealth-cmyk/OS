import { pgTable, text, timestamp, varchar, jsonb } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { users } from "./users.js";

// Audit Events - DSGVO compliance & change tracking
// Immutable log of all changes to sensitive entities
export const auditEvents = pgTable("audit_events", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  // Entity being modified
  entityType: varchar("entity_type", { length: 50 }).notNull(), // 'patient', 'staff', 'contract', etc.
  entityId: text("entity_id").notNull(),
  // Who changed it
  changedByUserId: text("changed_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  changedByAgentId: text("changed_by_agent_id"), // For agent-driven changes (e.g., sync jobs)
  // What changed
  action: varchar("action", { length: 20 }).notNull(), // 'CREATE', 'UPDATE', 'DELETE', 'SOFT_DELETE'
  oldValues: jsonb("old_values"), // Previous values (null for CREATE)
  newValues: jsonb("new_values"), // New values (null for DELETE)
  // Immutable timestamp
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type AuditEvent = typeof auditEvents.$inferSelect;
export type NewAuditEvent = typeof auditEvents.$inferInsert;
