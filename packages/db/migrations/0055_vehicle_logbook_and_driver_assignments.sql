-- Migration: Vehicle Logbook and Driver Assignments (GRAAAAAA-1746)
-- Adds vehicle_logbook and vehicle_driver_assignments tables with RLS

-- ───────────────────────────────────────────────────────────────────────────────
-- Enums
-- ───────────────────────────────────────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE "vehicle_logbook_reason" AS ENUM ('tour', 'maintenance', 'private_use', 'other');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
  CREATE TYPE "vehicle_logbook_status" AS ENUM ('active', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
  CREATE TYPE "vehicle_driver_assignment_status" AS ENUM ('active', 'inactive');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- vehicle_logbook
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "vehicle_logbook" (
  "id"             TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id"      TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  "vehicle_id"     TEXT NOT NULL,
  "user_id"        TEXT NOT NULL,
  "reason"         vehicle_logbook_reason NOT NULL,
  "status"         vehicle_logbook_status NOT NULL DEFAULT 'active',
  "started_at"     TIMESTAMPTZ NOT NULL,
  "ended_at"       TIMESTAMPTZ,
  "start_mileage"  INTEGER,
  "end_mileage"    INTEGER,
  "notes"          TEXT,
  "created_at"     TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at"     TIMESTAMPTZ NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "vehicle_logbook_tenant_id_idx"
  ON "vehicle_logbook" ("tenant_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "vehicle_logbook_vehicle_id_idx"
  ON "vehicle_logbook" ("vehicle_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "vehicle_logbook_user_id_idx"
  ON "vehicle_logbook" ("user_id");
--> statement-breakpoint

ALTER TABLE "vehicle_logbook" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
  CREATE POLICY "vehicle_logbook_tenant_isolation"
    ON "vehicle_logbook"
    USING (
      "tenant_id" = current_setting('app.current_tenant_id', true)
    );
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- vehicle_driver_assignments
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "vehicle_driver_assignments" (
  "id"          TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id"   TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  "vehicle_id"  TEXT NOT NULL,
  "user_id"     TEXT NOT NULL,
  "status"      vehicle_driver_assignment_status NOT NULL DEFAULT 'active',
  "valid_from"  TIMESTAMPTZ NOT NULL,
  "valid_to"    TIMESTAMPTZ,
  "notes"       TEXT,
  "created_at"  TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at"  TIMESTAMPTZ NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "vehicle_driver_assignments_tenant_id_idx"
  ON "vehicle_driver_assignments" ("tenant_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "vehicle_driver_assignments_vehicle_id_idx"
  ON "vehicle_driver_assignments" ("vehicle_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "vehicle_driver_assignments_user_id_idx"
  ON "vehicle_driver_assignments" ("user_id");
--> statement-breakpoint

ALTER TABLE "vehicle_driver_assignments" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
  CREATE POLICY "vehicle_driver_assignments_tenant_isolation"
    ON "vehicle_driver_assignments"
    USING (
      "tenant_id" = current_setting('app.current_tenant_id', true)
    );
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
