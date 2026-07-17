-- Migration 0094: care_plans FK repair — split FK constraints from column adds
-- Context: Migration 0091 journal `when` (1748390400000) < last applied (0093, 1779720000000),
-- so Drizzle's folderMillis > lastApplied.created_at check skipped it on every deploy.
-- This migration uses when=1779720200000 (after 0093) so Drizzle will apply it. GRAAAAAA-2668

-- 1. Ensure plan_source enum exists
DO $$ BEGIN
  CREATE TYPE plan_source AS ENUM ('sis', 'hkp_verordnung', 'pflegevertrag', 'kostenvoranschlag', 'manuell');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- 2. Make sis_id nullable
ALTER TABLE care_plans ALTER COLUMN sis_id DROP NOT NULL;

-- 3. Add plan_source column (no FK, safe)
ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS plan_source plan_source NOT NULL DEFAULT 'sis';

-- 4. Add text/uuid reference columns WITHOUT FK constraints first
ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS hkp_verordnung_id uuid;
ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS pflegevertrag_id text;
ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS kostenvoranschlag_id text;
ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS manual_reason text;

-- 5. Add care_plan_id to hkp_verordnungen (text, no FK first)
ALTER TABLE hkp_verordnungen ADD COLUMN IF NOT EXISTS care_plan_id text;
CREATE INDEX IF NOT EXISTS IF NOT EXISTS hkp_verordnungen_care_plan_idx ON hkp_verordnungen (care_plan_id);

-- 6. Backfill
UPDATE care_plans SET plan_source = 'sis' WHERE plan_source IS NULL;

-- 7. Add FK constraints separately (each in own DO block to be fault-tolerant)
DO $$ BEGIN
  ALTER TABLE care_plans ADD CONSTRAINT care_plans_hkp_verordnung_id_fkey
    FOREIGN KEY (hkp_verordnung_id) REFERENCES hkp_verordnungen(id) ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE hkp_verordnungen ADD CONSTRAINT hkp_verordnungen_care_plan_id_fkey
    FOREIGN KEY (care_plan_id) REFERENCES care_plans(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN null;
END $$;
