import {
  pgTable,
  pgEnum,
  text,
  timestamp,
  jsonb,
  integer,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

export const importSessionStatusEnum = pgEnum("import_session_status", [
  "pending",
  "mapping",
  "confirmed",
  "cancelled",
]);

export const importRowStatusEnum = pgEnum("import_row_status", [
  "pending",
  "ok",
  "error",
  "skipped",
]);

export const importEntityTypeEnum = pgEnum("import_entity_type", [
  "patient",
  "staff",
]);

// One upload session per CSV/XLS file
export const dataImportSessions = pgTable("data_import_sessions", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  entityType: importEntityTypeEnum("entity_type").notNull(),
  status: importSessionStatusEnum("status").notNull().default("pending"),
  fileName: text("file_name").notNull(),
  // Raw headers detected in the file
  headers: text("headers").array().default([]),
  // User-defined or auto-detected column mapping: { targetField: sourceHeader }
  columnMapping: jsonb("column_mapping")
    .$type<Record<string, string>>()
    .default({}),
  totalRows: integer("total_rows").notNull().default(0),
  importedRows: integer("imported_rows").notNull().default(0),
  errorRows: integer("error_rows").notNull().default(0),
  skippedRows: integer("skipped_rows").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// One row per data row in the uploaded file
export const dataImportRows = pgTable("data_import_rows", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  sessionId: text("session_id")
    .notNull()
    .references(() => dataImportSessions.id, { onDelete: "cascade" }),
  rowIndex: integer("row_index").notNull(),
  rawData: jsonb("raw_data")
    .$type<Record<string, string>>()
    .notNull()
    .default({}),
  mappedData: jsonb("mapped_data").$type<Record<string, string>>().default({}),
  status: importRowStatusEnum("status").notNull().default("pending"),
  error: text("error"),
  createdEntityId: text("created_entity_id"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
