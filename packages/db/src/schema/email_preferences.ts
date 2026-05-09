import {
  pgTable,
  text,
  timestamp,
  boolean,
  index,
  unique,
} from "drizzle-orm/pg-core";
import { users } from "./users.js";

// Per-user email opt-out preferences (DSGVO/CAN-SPAM compliance).
// A missing row = subscribed; a row with unsubscribedAt set = opted out.
export const emailPreferences = pgTable(
  "email_preferences",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Globally unsubscribed from all marketing email sequences
    unsubscribedAll: boolean("unsubscribed_all").notNull().default(false),
    unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("uq_email_preferences_user").on(table.userId),
    index("email_preferences_user_idx").on(table.userId),
  ],
);

export type EmailPreferences = typeof emailPreferences.$inferSelect;
export type NewEmailPreferences = typeof emailPreferences.$inferInsert;
