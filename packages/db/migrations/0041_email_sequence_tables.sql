-- Migration: email_sequence_tables
-- Creates email_preferences, email_sequence_enrollments, and email_sequence_logs tables.
-- These tables were defined in schema but never migrated.

DO $$ BEGIN
  CREATE TYPE "email_sequence_status" AS ENUM ('active', 'paused', 'completed', 'unsubscribed');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint

DO $$ BEGIN
  CREATE TYPE "email_send_status" AS ENUM ('scheduled', 'sent', 'suppressed', 'failed');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "email_preferences" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "user_id" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "unsubscribed_all" boolean NOT NULL DEFAULT false,
  "unsubscribed_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS IF NOT EXISTS "uq_email_preferences_user" ON "email_preferences" ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "email_preferences_user_idx" ON "email_preferences" ("user_id");
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "email_sequence_enrollments" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "user_id" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "sequence_id" varchar(100) NOT NULL,
  "status" "email_sequence_status" NOT NULL DEFAULT 'active',
  "enrolled_at" timestamptz NOT NULL DEFAULT now(),
  "completed_at" timestamptz,
  "unsubscribed_at" timestamptz
);
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS IF NOT EXISTS "uq_email_enrollment_user_sequence" ON "email_sequence_enrollments" ("user_id", "sequence_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "email_enrollment_user_idx" ON "email_sequence_enrollments" ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "email_enrollment_sequence_idx" ON "email_sequence_enrollments" ("sequence_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "email_enrollment_status_idx" ON "email_sequence_enrollments" ("status");
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "email_sequence_logs" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "enrollment_id" text NOT NULL REFERENCES "email_sequence_enrollments"("id") ON DELETE CASCADE,
  "user_id" text NOT NULL,
  "sequence_id" varchar(100) NOT NULL,
  "email_id" varchar(100) NOT NULL,
  "sequence_day" integer NOT NULL,
  "scheduled_at" timestamptz NOT NULL,
  "sent_at" timestamptz,
  "status" "email_send_status" NOT NULL DEFAULT 'scheduled',
  "retry_count" integer NOT NULL DEFAULT 0,
  "is_test_send" boolean NOT NULL DEFAULT false,
  "tracking_token" text,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "email_log_enrollment_idx" ON "email_sequence_logs" ("enrollment_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "email_log_user_idx" ON "email_sequence_logs" ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "email_log_scheduled_at_idx" ON "email_sequence_logs" ("scheduled_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "email_log_status_idx" ON "email_sequence_logs" ("status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "email_log_tracking_token_idx" ON "email_sequence_logs" ("tracking_token");
