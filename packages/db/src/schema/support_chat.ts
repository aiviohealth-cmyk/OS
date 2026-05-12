import { pgTable, text, jsonb, timestamp } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { vector } from "drizzle-orm/pg-core/columns/vector_extension/vector";
import { users } from "./users.js";
import { tenants } from "./tenants.js";

// support_documents table
export const supportDocuments = pgTable("support_documents", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  content: text("content").notNull(),
  embedding: vector("embedding", { dimensions: 1536 }).notNull(),
  tenantScope: text("tenant_scope").notNull(),
  sourceUrl: text("source_url"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// support_chat_sessions table
export const supportChatSessions = pgTable("support_chat_sessions", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  messages: jsonb("messages")
    .$type<Array<{ role: string; content: string; timestamp: string }>>()
    .notNull()
    .default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// Relations
export const supportChatSessionsRelations = relations(supportChatSessions, ({ one }) => ({
  user: one(users, {
    fields: [supportChatSessions.userId],
    references: [users.id],
  }),
  tenant: one(tenants, {
    fields: [supportChatSessions.tenantId],
    references: [tenants.id],
  }),
}));
