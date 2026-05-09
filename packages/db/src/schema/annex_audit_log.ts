import { pgTable, pgEnum, text, varchar, timestamp } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { contracts } from "./contracts.js";
import { patients } from "./patients.js";
import { users } from "./users.js";

export const annexTypeEnum = pgEnum("annex_type", ["A", "B", "C", "D"]);
export const annexActionEnum = pgEnum("annex_action", [
  "signed",
  "revoked",
  "acknowledged",
]);

export const annexAuditLog = pgTable("annex_audit_log", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  contractId: text("contract_id")
    .notNull()
    .references(() => contracts.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  annexType: annexTypeEnum("annex_type").notNull(),
  action: annexActionEnum("action").notNull(),
  deviceId: text("device_id"),
  ipAddress: varchar("ip_address", { length: 45 }),
  actorUserId: text("actor_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type AnnexAuditLog = typeof annexAuditLog.$inferSelect;
export type NewAnnexAuditLog = typeof annexAuditLog.$inferInsert;
