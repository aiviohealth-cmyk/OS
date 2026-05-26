import { pgTable, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";

export const equipmentTypeEnum = pgEnum("equipment_type", [
  "wheelchair",
  "walker",
  "bed",
  "commode",
  "shower_chair",
  "hospital_bed",
  "oxygen_equipment",
  "suction_equipment",
  "other",
]);

export const equipmentStatusEnum = pgEnum("equipment_status", ["present", "applied", "missing"]);

export const equipmentChecklist = pgTable("equipment_checklist", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  clientId: text("client_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  equipmentType: equipmentTypeEnum("equipment_type").notNull(),
  status: equipmentStatusEnum("status").notNull().default("missing"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type EquipmentChecklist = typeof equipmentChecklist.$inferSelect;
export type NewEquipmentChecklist = typeof equipmentChecklist.$inferInsert;
export type EquipmentChecklistRow = typeof equipmentChecklist.$inferSelect;
export type NewEquipmentChecklistRow = typeof equipmentChecklist.$inferInsert;
