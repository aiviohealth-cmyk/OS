import { pgTable, uuid, jsonb, timestamp } from "drizzle-orm/pg-core";

export const supportChatSessions = pgTable("support_chat_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  tenantId: uuid("tenant_id").notNull(),
  messages: jsonb("messages").notNull(), // Array of {role, content, timestamp}
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type SupportChatSession = typeof supportChatSessions.$inferSelect;
export type NewSupportChatSession = typeof supportChatSessions.$inferInsert;
