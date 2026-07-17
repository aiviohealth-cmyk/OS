-- Migration 0090: SIS-optional care_plans + plan_source enum
-- The Drizzle schema (care_plans.ts) already has these columns since PR #618 (a8fe6729),
-- but the DB migration from PR #613 (0254caf7) was never applied.
-- Using IF NOT EXISTS / DO blocks so this is safe to re-run.

-- 1. Create plan_source enum (idempotent)
DO $$ BEGIN
  CREATE TYPE plan_source AS ENUM ('sis', 'hkp_verordnung', 'pflegevertrag', 'kostenvoranschlag', 'manuell');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- 2. Make care_plans.sis_id nullable (was NOT NULL in original schema)
ALTER TABLE care_plans ALTER COLUMN sis_id DROP NOT NULL;

-- 3. Add plan_source column to care_plans
ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS plan_source plan_source NOT NULL DEFAULT 'sis';

-- 4. Add additional FK reference columns
-- hkp_verordnungen.id is uuid; use uuid type to satisfy FK type constraint
ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS hkp_verordnung_id uuid REFERENCES hkp_verordnungen(id) ON DELETE RESTRICT;
ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS pflegevertrag_id text;
ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS kostenvoranschlag_id text;
ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS manual_reason text;

-- 5. Backfill: existing records get plan_source = 'sis'
UPDATE care_plans SET plan_source = 'sis' WHERE plan_source IS NULL;

-- 6. Add care_plan_id FK to hkp_verordnungen (circular ref at DB level is fine)
ALTER TABLE hkp_verordnungen ADD COLUMN IF NOT EXISTS care_plan_id text REFERENCES care_plans(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS IF NOT EXISTS hkp_verordnungen_care_plan_idx ON hkp_verordnungen (care_plan_id);
