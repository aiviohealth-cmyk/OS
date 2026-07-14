import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { employeeQualifications } from "./employee_qualifications.js";

export const employeeQualificationDocuments = pgTable("employee_qualification_documents", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  employeeQualificationId: text("employee_qualification_id")
    .notNull()
    .references(() => employeeQualifications.id, { onDelete: "cascade" }),
  storageKey: text("storage_key").notNull(),
  filename: text("filename").notNull(),
  mimetype: text("mimetype"),
  uploadedAt: timestamp("uploaded_at", { withTimezone: true }).notNull().defaultNow(),
});

export type EmployeeQualificationDocument = typeof employeeQualificationDocuments.$inferSelect;
export type NewEmployeeQualificationDocument = typeof employeeQualificationDocuments.$inferInsert;
