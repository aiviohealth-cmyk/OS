-- Tours Module (GRAAAAAA-338) — migration 0010
-- Depends on: 0000_initial.sql (tenants), 0001_stammdaten.sql (staff)
-- Note: visit.tour_id FK constraint added after GRAAAAAA-337 (visits table) lands.

DO $$ BEGIN
CREATE TYPE "public"."tour_status" AS ENUM('draft', 'scheduled', 'in_progress', 'completed');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE TYPE "public"."check_event_type" AS ENUM('check_in', 'check_out');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "tours" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" text NOT NULL,
  "date" date NOT NULL,
  "staff_id" text NOT NULL,
  "status" "tour_status" NOT NULL DEFAULT 'draft',
  "notes" text,
  "deleted_at" timestamp with time zone,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint

-- check_events stores GPS + client timestamp per check-in/check-out.
-- visit_id will get a FK constraint once the visits table (GRAAAAAA-337) is applied.
CREATE TABLE IF NOT EXISTS "check_events" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" text NOT NULL,
  "visit_id" text NOT NULL,
  "type" "check_event_type" NOT NULL,
  "client_timestamp" timestamp with time zone NOT NULL,
  "gps_lat" double precision,
  "gps_lng" double precision,
  "device_id" text,
  "synced_at" timestamp with time zone,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint

DO $$ BEGIN
ALTER TABLE "tours"
  ADD CONSTRAINT "tours_tenant_id_tenants_id_fk"
  FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
ALTER TABLE "tours"
  ADD CONSTRAINT "tours_staff_id_staff_id_fk"
  FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
ALTER TABLE "check_events"
  ADD CONSTRAINT "check_events_tenant_id_tenants_id_fk"
  FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

-- RLS: Row-Level Security for multi-tenant isolation
ALTER TABLE "tours" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

ALTER TABLE "check_events" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_tours_select" ON "tours"
  FOR SELECT
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_tours_insert" ON "tours"
  FOR INSERT
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_tours_update" ON "tours"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_tours_delete" ON "tours"
  FOR DELETE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_check_events_select" ON "check_events"
  FOR SELECT
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_check_events_insert" ON "check_events"
  FOR INSERT
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

-- Performance indexes
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "tours_tenant_date_idx" ON "tours" ("tenant_id", "date");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "tours_tenant_staff_idx" ON "tours" ("tenant_id", "staff_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "check_events_visit_idx" ON "check_events" ("visit_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "check_events_tenant_idx" ON "check_events" ("tenant_id", "created_at" DESC);