import { integer, pgEnum, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { employeeQualifications } from "./employee_qualifications.js";
import { staff } from "./staff.js";
import { tenants } from "./tenants.js";
import { users } from "./users.js";

export const employeeDocumentTypeEnum = pgEnum("employee_document_type", [
  "arbeitsvertrag",
  "lohnabrechnung",
  "zeugnis",
  "zertifikat",
  "sonstiges",
]);

export const employeeDocuments = pgTable("employee_documents", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  staffId: text("staff_id")
    .notNull()
    .references(() => staff.id, { onDelete: "cascade" }),
  documentType: employeeDocumentTypeEnum("document_type").notNull(),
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
  qualificationId: text("qualification_id").references(() => employeeQualifications.id, {
    onDelete: "set null",
  }),
});

export type EmployeeDocument = typeof employeeDocuments.$inferSelect;
export type NewEmployeeDocument = typeof employeeDocuments.$inferInsert;
