-- Migration 0107: Add care_plan_id to leistungsplanungen + kostentraeger to leistungsplanung_positionen
-- Issue: GRAAAAAA-7234 added these columns to the schema but never created a migrations/ entry.
-- The deployment pod runs from packages/db/migrations/, so staging was missing both columns.
-- Root cause of HTTP 500 on GET /v1/kv/patients/:id/leistungsplanungen (care_plan_id missing).

-- 1. Add care_plan_id to leistungsplanungen (FK to care_plans, nullable)
ALTER TABLE "leistungsplanungen"
  ADD COLUMN IF NOT EXISTS "care_plan_id" text REFERENCES care_plans(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "leistungsplanungen_care_plan_id_idx" ON "leistungsplanungen" ("care_plan_id");

-- 2. kostentraeger enum type (idempotent — may already exist from drizzle migration path)
DO $$ BEGIN
  CREATE TYPE "public"."kostentraeger" AS ENUM('sgb_xi', 'sgb_v', 'sgb_xii', 'selbstzahler');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 3. Add kostentraeger column to leistungsplanung_positionen
ALTER TABLE "leistungsplanung_positionen"
  ADD COLUMN IF NOT EXISTS "kostentraeger" "kostentraeger" NOT NULL DEFAULT 'sgb_xi';

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "leistungsplanung_positionen_kostentraeger_idx"
  ON "leistungsplanung_positionen" ("kostentraeger");
