-- Migration 0091: Repair 0090 — idempotent re-apply of care_plans SIS-optional columns
-- Context: 0090 was recorded in __drizzle_migrations (via migration pod) but the DDL
-- silently failed on staging, leaving plan_source + FK columns absent.
-- This migration re-applies all 0090 DDL with IF NOT EXISTS guards so it is safe
-- regardless of current DB state. Fixes: GRAAAAAA-2668

-- 1. Create plan_source enum (idempotent)
DO $$ BEGIN
  CREATE TYPE plan_source AS ENUM ('sis', 'hkp_verordnung', 'pflegevertrag', 'kostenvoranschlag', 'manuell');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- 2. Make care_plans.sis_id nullable (idempotent — DROP NOT NULL on already-nullable col is no-op)
ALTER TABLE care_plans ALTER COLUMN sis_id DROP NOT NULL;

-- 3. Add plan_source column (idempotent)
ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS plan_source plan_source NOT NULL DEFAULT 'sis';

-- 4. Add FK reference columns
ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS hkp_verordnung_id uuid REFERENCES hkp_verordnungen(id) ON DELETE RESTRICT;
ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS pflegevertrag_id text;
ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS kostenvoranschlag_id text;
ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS manual_reason text;

-- 5. Add care_plan_id back-reference on hkp_verordnungen
ALTER TABLE hkp_verordnungen ADD COLUMN IF NOT EXISTS care_plan_id text REFERENCES care_plans(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS IF NOT EXISTS hkp_verordnungen_care_plan_idx ON hkp_verordnungen (care_plan_id);

-- 6. Backfill existing rows
UPDATE care_plans SET plan_source = 'sis' WHERE plan_source IS NULL;
