-- Rollback 0078: care_plans - Remove source reference fields
-- Issue: GRAAAAAA-2650

-- 1. Drop indexes
DROP INDEX IF EXISTS care_plans_kostenvoranschlag_idx;
DROP INDEX IF EXISTS care_plans_pflegevertrag_idx;
DROP INDEX IF EXISTS care_plans_hkp_verordnung_idx;

-- 2. Drop columns
ALTER TABLE care_plans DROP COLUMN IF EXISTS manual_reason;
ALTER TABLE care_plans DROP COLUMN IF EXISTS kostenvoranschlag_id;
ALTER TABLE care_plans DROP COLUMN IF EXISTS pflegevertrag_id;
ALTER TABLE care_plans DROP COLUMN IF EXISTS hkp_verordnung_id;
