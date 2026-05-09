import {
  pgTable,
  uuid,
  text,
  jsonb,
  timestamp,
  pgEnum,
} from "drizzle-orm/pg-core";

export const tenantScopeEnum = pgEnum("tenant_scope_enum", [
  "global",
  "tenant",
]);

export const supportDocuments = pgTable("support_documents", {
  id: uuid("id").primaryKey().defaultRandom(),
  content: text("content").notNull(),
  embedding: text("embedding"), // Stored as vector(1536)
  tenantScope: text("tenant_scope")
    .notNull()
    .$type<"global" | `tenant:${string}`>()
    .$default(() => "global"),
  sourceUrl: text("source_url"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type SupportDocument = typeof supportDocuments.$inferSelect;
export type NewSupportDocument = typeof supportDocuments.$inferInsert;
