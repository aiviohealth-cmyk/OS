-- Migration 0078: care_plans - Add source reference fields
-- Erstellt: 2026-05-24
-- Issue: GRAAAAAA-2650
-- Rollback: 0078_care_plan_add_source_fields/down.sql

-- 1. Add hkp_verordnung_id column
ALTER TABLE care_plans
  ADD COLUMN IF NOT EXISTS hkp_verordnung_id text REFERENCES hkp_verordnungen(id) ON DELETE RESTRICT;

-- 2. Add pflegevertrag_id column
ALTER TABLE care_plans
  ADD COLUMN IF NOT EXISTS pflegevertrag_id text;

-- 3. Add kostenvoranschlag_id column
ALTER TABLE care_plans
  ADD COLUMN IF NOT EXISTS kostenvoranschlag_id text;

-- 4. Add manual_reason column
ALTER TABLE care_plans
  ADD COLUMN IF NOT EXISTS manual_reason text;

-- 5. Create indexes for performance
CREATE INDEX IF NOT EXISTS care_plans_hkp_verordnung_idx ON care_plans (hkp_verordnung_id);
CREATE INDEX IF NOT EXISTS care_plans_pflegevertrag_idx ON care_plans (pflegevertrag_id);
CREATE INDEX IF NOT EXISTS care_plans_kostenvoranschlag_idx ON care_plans (kostenvoranschlag_id);
