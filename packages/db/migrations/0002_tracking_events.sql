-- Activation Tracking Events table
-- Stores all PLG metrics events; designed for PostgreSQL with BigQuery-compatible schema.
CREATE TABLE IF NOT EXISTS "tracking_events" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" text,
  "user_id" text,
  "session_id" varchar(128),
  "event_type" varchar(100) NOT NULL,
  "properties" jsonb DEFAULT '{}',
  "schema_version" varchar(10) NOT NULL DEFAULT '1',
  "source" varchar(20) NOT NULL DEFAULT 'api',
  "ip_hash" varchar(64),
  "occurred_at" timestamp with time zone NOT NULL DEFAULT now(),
  "received_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "tracking_events_tenant_idx" ON "tracking_events" ("tenant_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "tracking_events_event_type_idx" ON "tracking_events" ("event_type");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "tracking_events_occurred_at_idx" ON "tracking_events" ("occurred_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "tracking_events_user_idx" ON "tracking_events" ("user_id");
