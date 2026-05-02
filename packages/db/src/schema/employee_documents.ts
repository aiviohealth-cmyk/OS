import { pgTable, text, timestamp, varchar, pgEnum, integer } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { staff } from "./staff.js";

export const employeeDocTypeEnum = pgEnum("employee_doc_type", [
  "arbeitsvertrag",
  "lohnabrechnung",
  "bescheinigung",
  "other",
]);

// Employee-specific documents for the Self-Service portal.
// Access control: only the owning staff member can read their own documents.
// Admins can upload for any staff member and see the full set.
export const employeeDocuments = pgTable("employee_documents", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  staffId: text("staff_id")
    .notNull()
    .references(() => staff.id, { onDelete: "cascade" }),
  docType: employeeDocTypeEnum("doc_type").notNull(),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  s3Key: text("s3_key").notNull(),
  contentType: varchar("content_type", { length: 100 }).notNull().default("application/pdf"),
  fileSizeBytes: integer("file_size_bytes"),
  uploadedBy: text("uploaded_by"),
  year: integer("year"),
  month: integer("month"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type EmployeeDocument = typeof employeeDocuments.$inferSelect;
export type NewEmployeeDocument = typeof employeeDocuments.$inferInsert;
