-- Rollback: 0077_care_plan_sis_optional
-- WARNING: This removes plan_source data and re-enforces NOT NULL on sis_id

ALTER TABLE hkp_verordnungen DROP COLUMN IF EXISTS care_plan_id;

ALTER TABLE care_plans DROP COLUMN IF EXISTS plan_source;

ALTER TABLE care_plans
  ALTER COLUMN sis_id SET NOT NULL;

-- Note: leistungsart enum value cannot be safely removed in Postgres without recreating type
-- Note: plan_source type left in place to avoid cascading issues
