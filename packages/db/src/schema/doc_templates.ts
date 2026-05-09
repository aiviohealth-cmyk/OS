import {
  pgTable,
  text,
  timestamp,
  varchar,
  jsonb,
  boolean,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { docTypeEnum } from "./doc_entries.js";

// Dokumentationsvorlagen (templates)
export const docTemplates = pgTable("doc_templates", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id").references(() => tenants.id, {
    onDelete: "cascade",
  }),
  name: varchar("name", { length: 200 }).notNull(),
  docType: docTypeEnum("doc_type").notNull(),
  // JSON Schema for content validation
  schema: jsonb("schema").$type<Record<string, unknown>>().notNull(),
  // Default content to prefill when creating entries
  defaultContent: jsonb("default_content").$type<Record<string, unknown>>(),
  // System-provided vs. custom templates
  isSystem: boolean("is_system").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type DocTemplate = typeof docTemplates.$inferSelect;
export type NewDocTemplate = typeof docTemplates.$inferInsert;
