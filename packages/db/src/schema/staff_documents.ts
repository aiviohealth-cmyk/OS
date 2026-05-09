import { pgTable, text, timestamp, varchar, pgEnum } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { staff } from "./staff.js";
import { users } from "./users.js";

export const staffDocumentTypeEnum = pgEnum("staff_document_type", [
  "arbeitsvertrag",
  "lohnabrechnung",
  "zeugnis",
  "sonstiges",
]);

export const staffDocuments = pgTable("staff_documents", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  staffId: text("staff_id")
    .notNull()
    .references(() => staff.id, { onDelete: "cascade" }),
  documentType: staffDocumentTypeEnum("document_type").notNull(),
  filename: varchar("filename", { length: 255 }).notNull(),
  storageKey: text("storage_key").notNull(),
  uploadedAt: timestamp("uploaded_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  uploadedByUserId: text("uploaded_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type StaffDocument = typeof staffDocuments.$inferSelect;
export type NewStaffDocument = typeof staffDocuments.$inferInsert;
