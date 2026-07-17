import { pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";

export const gkvSyncChanges = pgTable("gkv_sync_changes", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  gkvIkNummer: varchar("gkv_ik_nummer", { length: 9 }).notNull(),
  gkvName: varchar("gkv_name", { length: 255 }).notNull(),
  fieldName: varchar("field_name", { length: 100 }).notNull(),
  oldValue: text("old_value"),
  newValue: text("new_value"),
  syncTimestamp: timestamp("sync_timestamp", { withTimezone: true }).notNull().defaultNow(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  acceptedByUserId: text("accepted_by_user_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type GkvSyncChange = typeof gkvSyncChanges.$inferSelect;
export type NewGkvSyncChange = typeof gkvSyncChanges.$inferInsert;
