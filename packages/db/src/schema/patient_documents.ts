import { pgTable, text, timestamp, varchar, pgEnum, integer } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { users } from "./users.js";

export const patientDocumentTypeEnum = pgEnum("patient_document_type", [
  "kv",
  "arztbrief",
  "bescheid",
  "pflegeplanung",
  "sonstiges",
]);

export const patientDocuments = pgTable("patient_documents", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  documentType: patientDocumentTypeEnum("document_type").notNull(),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  storageKey: text("storage_key").notNull(),
  mimeType: varchar("mime_type", { length: 127 }).notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  versionNumber: integer("version_number").notNull().default(1),
  uploadedByUserId: text("uploaded_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  supersededAt: timestamp("superseded_at", { withTimezone: true }),
});

export type PatientDocument = typeof patientDocuments.$inferSelect;
export type NewPatientDocument = typeof patientDocuments.$inferInsert;
