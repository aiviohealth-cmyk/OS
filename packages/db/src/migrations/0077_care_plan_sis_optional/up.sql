-- Migration 0077: SIS-optional care_plans + plan_source + sgb_v_behandlungspflege + hkp FK
-- Erstellt: 2026-05-24
-- Issue: GRAAAAAA-2649
-- Rollback: 0077_care_plan_sis_optional/down.sql

-- 1. plan_source enum
CREATE TYPE IF NOT EXISTS plan_source AS ENUM (
  'sis',
  'hkp_verordnung',
  'pflegevertrag',
  'kostenvoranschlag',
  'manuell'
);

-- 2. care_plans: sis_id nullable, add plan_source column
ALTER TABLE care_plans
  ALTER COLUMN sis_id DROP NOT NULL;

ALTER TABLE care_plans
  ADD COLUMN IF NOT EXISTS plan_source plan_source NOT NULL DEFAULT 'sis';

-- 3. Backfill: existing care_plans get plan_source='sis'
UPDATE care_plans SET plan_source = 'sis' WHERE plan_source IS NULL;

-- 4. leistungsart enum: add sgb_v_behandlungspflege
ALTER TYPE leistungsart ADD VALUE IF NOT EXISTS 'sgb_v_behandlungspflege';

-- 5. hkp_verordnungen: add care_plan_id FK (nullable)
ALTER TABLE hkp_verordnungen
  ADD COLUMN IF NOT EXISTS care_plan_id text REFERENCES care_plans(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS hkp_verordnungen_care_plan_idx ON hkp_verordnungen (care_plan_id);
