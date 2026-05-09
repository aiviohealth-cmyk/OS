<<<<<<< HEAD
import { jsonb, pgEnum, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { patients } from "./patients.js";
import { staff } from "./staff.js";
import { tenants } from "./tenants.js";
=======
import { pgTable, text, timestamp, varchar, pgEnum, jsonb, uuid } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { staff } from "./staff.js";
>>>>>>> develop

export const docTypeEnum = pgEnum("doc_type", [
  "SIS",
  "CARE_PLAN",
  "VISIT_NOTE",
  "WOUND",
  "MEDICATION",
  "CUSTOM",
]);

export const docStatusEnum = pgEnum("doc_status", ["DRAFT", "FINAL", "CORRECTED", "ARCHIVED"]);

// Dokumentationseinträge (Haupt-Dokumentationsdatensatz)
export const docEntries = pgTable("doc_entries", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  docType: docTypeEnum("doc_type").notNull(),
  templateId: text("template_id"),
  createdBy: text("created_by")
    .notNull()
    .references(() => staff.id, { onDelete: "restrict" }),
  signedBy: text("signed_by").references(() => staff.id, { onDelete: "restrict" }),
  signedAt: timestamp("signed_at", { withTimezone: true }),
  // Strukturierte Dokumentation (type-spezifisch)
  content: jsonb("content").$type<Record<string, unknown>>().notNull(),
  status: docStatusEnum("status").notNull().default("DRAFT"),
  // Offline-Erkennung & Idempotenz
  clientId: varchar("client_id", { length: 36 }).unique(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type DocEntry = typeof docEntries.$inferSelect;
export type NewDocEntry = typeof docEntries.$inferInsert;
