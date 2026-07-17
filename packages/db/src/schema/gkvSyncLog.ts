import { pgTable, text, timestamp, varchar, integer, uuid } from "drizzle-orm/pg-core";

/**
 * GKV Sync Log - Protokoll der GKV-Synchronisationen
 * Wird für Audit-Zwecke und Monitoring verwendet
 */
export const gkvSyncLog = pgTable("gkv_sync_log", {
  id: uuid("id").primaryKey().default("gen_random_uuid()"),
  syncTimestamp: timestamp("sync_timestamp", { withTimezone: true }).notNull().defaultNow(),
  sourceUrl: text("source_url").notNull(),
  totalCount: integer("total_count").notNull().default(0),
  insertedCount: integer("inserted_count").notNull().default(0),
  updatedCount: integer("updated_count").notNull().default(0),
  unchangedCount: integer("unchanged_count").notNull().default(0),
  errorCount: integer("error_count").notNull().default(0),
  errorMessage: text("error_message"),
  durationMs: integer("duration_ms"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type GkvSyncLog = typeof gkvSyncLog.$inferSelect;
export type NewGkvSyncLog = typeof gkvSyncLog.$inferInsert;
