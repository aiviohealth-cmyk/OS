-- Migration: Vehicles schema + aktivierte_lk_ids backfill (GRAAAAAA-1089 hotfix)
-- Adds vehicles table and ensures aktivierte_lk_ids exists in tenant_config

-- ───────────────────────────────────────────────────────────────────────────────
-- Enums (IF NOT EXISTS via DO block for idempotency)
-- ───────────────────────────────────────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE "vehicle_type" AS ENUM ('pkw', 'transporter', 'fahrrad', 'e-bike', 'other');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
  CREATE TYPE "vehicle_status" AS ENUM ('active', 'inactive', 'in_maintenance');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- vehicles
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "vehicles" (
  "id"               TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id"        TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  "name"             TEXT NOT NULL,
  "license_plate"    TEXT,
  "type"             vehicle_type NOT NULL,
  "capacity_persons" INTEGER NOT NULL DEFAULT 1,
  "notes"            TEXT,
  "status"           vehicle_status NOT NULL DEFAULT 'active',
  "created_at"       TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at"       TIMESTAMPTZ NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "vehicles_tenant_id_idx"
  ON "vehicles" ("tenant_id");
--> statement-breakpoint

ALTER TABLE "vehicles" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
  CREATE POLICY "vehicles_tenant_isolation"
    ON "vehicles"
    USING (
      "tenant_id" = current_setting('app.current_tenant_id', true)
    );
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- tenant_config: ensure aktivierte_lk_ids column exists
-- (0037_pflegedienst_settings.sql was missing from _journal.json)
-- ───────────────────────────────────────────────────────────────────────────────

ALTER TABLE "tenant_config"
  ADD COLUMN IF NOT EXISTS "aktivierte_lk_ids" TEXT[] NOT NULL DEFAULT '{}';
--> statement-breakpoint
