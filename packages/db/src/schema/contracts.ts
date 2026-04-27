import { pgTable, text, timestamp, varchar, date, pgEnum } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { kostentraeger } from "./kostentraeger.js";

export const sgbTypeEnum = pgEnum("sgb_type", [
  "XI", // Pflegeversicherung (SGB XI)
  "V", // Krankenversicherung (SGB V)
  "privat", // Private Versicherung
]);

export const contractStatusEnum = pgEnum("contract_status", [
  "active",
  "suspended",
  "terminated",
]);

// Contracts / Pflegeverträge (Patient ↔ Leistungskomplexe)
export const contracts = pgTable("contracts", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "restrict" }),
  kostentraegerId: text("kostentraeger_id")
    .notNull()
    .references(() => kostentraeger.id, { onDelete: "restrict" }),
  contractNumber: varchar("contract_number", { length: 50 }).notNull(),
  sgbType: sgbTypeEnum("sgb_type").notNull(),
  bundesland: varchar("bundesland", { length: 50 }).notNull().default("NRW"),
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  status: contractStatusEnum("status").notNull().default("active"),
  documentUrl: text("document_url"),
  // Soft delete
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Contract = typeof contracts.$inferSelect;
export type NewContract = typeof contracts.$inferInsert;
