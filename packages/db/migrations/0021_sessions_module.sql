-- Session API: Einsatz-Sessions for smartwatch voice documentation
-- Supports start/stop, transcription chunks, offline sync, and doc release

DO $$ BEGIN
CREATE TYPE "public"."session_status" AS ENUM('active', 'stopped', 'released', 'synced');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
CREATE TYPE "public"."session_end_reason" AS ENUM('geofence_exit', 'manual');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "sessions" (
  "id" text PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "patient_id" text NOT NULL REFERENCES "patients"("id") ON DELETE RESTRICT,
  "staff_id" text NOT NULL REFERENCES "staff"("id") ON DELETE RESTRICT,
  "tour_id" text REFERENCES "tours"("id") ON DELETE SET NULL,
  "doc_entry_id" text REFERENCES "doc_entries"("id") ON DELETE SET NULL,
  "status" "session_status" NOT NULL DEFAULT 'active',
  "geofence_trigger" boolean NOT NULL DEFAULT false,
  "start_lat" double precision,
  "start_lng" double precision,
  "end_reason" "session_end_reason",
  "stopped_at" timestamp with time zone,
  "released_at" timestamp with time zone,
  "release_data" jsonb,
  "session_local_id" varchar(64) UNIQUE,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "session_transcription_chunks" (
  "id" text PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "session_id" text NOT NULL REFERENCES "sessions"("id") ON DELETE CASCADE,
  "extracted_vital_signs" jsonb,
  "extracted_leistungen" jsonb,
  "extracted_zusatzleistungen" jsonb,
  "raw_text" text,
  "chunk_index" text NOT NULL DEFAULT '0',
  "client_timestamp" timestamp with time zone,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

-- RLS: tenant isolation via session-level setting
ALTER TABLE "sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "session_transcription_chunks" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "tenant_isolation" ON "sessions"
  USING (tenant_id = current_setting('app.current_tenant_id', true));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "tenant_isolation" ON "session_transcription_chunks"
  USING (tenant_id = current_setting('app.current_tenant_id', true));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "sessions_tenant_id_idx" ON "sessions" ("tenant_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "sessions_patient_id_idx" ON "sessions" ("patient_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "sessions_staff_id_idx" ON "sessions" ("staff_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "sessions_status_idx" ON "sessions" ("status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "sessions_tour_id_idx" ON "sessions" ("tour_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "session_chunks_session_id_idx" ON "session_transcription_chunks" ("session_id");--> statement-breakpoint