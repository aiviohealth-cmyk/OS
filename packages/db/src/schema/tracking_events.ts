import {
  pgTable,
  text,
  timestamp,
  varchar,
  jsonb,
  index,
} from "drizzle-orm/pg-core";

// Activation Tracking Events — PLG Metrics & DSGVO Audit
// Schema designed for PostgreSQL now, BigQuery-compatible for future migration.
// Do NOT store raw PII in properties; use tenant/user IDs only.
export const trackingEvents = pgTable(
  "tracking_events",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    // Tenant context (null = anonymous / pre-signup)
    tenantId: text("tenant_id"),
    // Actor (null = anonymous)
    userId: text("user_id"),
    // Session correlation (client-generated UUID)
    sessionId: varchar("session_id", { length: 128 }),
    // Event identity
    eventType: varchar("event_type", { length: 100 }).notNull(),
    // Arbitrary structured payload — must NOT contain PII
    properties: jsonb("properties").default({}),
    // Schema version for backward compatibility
    schemaVersion: varchar("schema_version", { length: 10 })
      .notNull()
      .default("1"),
    // Source: 'web', 'mobile', 'api', 'server'
    source: varchar("source", { length: 20 }).notNull().default("api"),
    // DSGVO: store hashed IP (SHA-256 hex), not raw
    ipHash: varchar("ip_hash", { length: 64 }),
    // Immutable event time (client-provided or server-stamped)
    occurredAt: timestamp("occurred_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    // Server receipt time
    receivedAt: timestamp("received_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("tracking_events_tenant_idx").on(table.tenantId),
    index("tracking_events_event_type_idx").on(table.eventType),
    index("tracking_events_occurred_at_idx").on(table.occurredAt),
    index("tracking_events_user_idx").on(table.userId),
  ],
);

export type TrackingEvent = typeof trackingEvents.$inferSelect;
export type NewTrackingEvent = typeof trackingEvents.$inferInsert;
