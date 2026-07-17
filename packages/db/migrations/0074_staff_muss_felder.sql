-- Migration 0074: Staff MUSS-Felder + selfServicePinHash
-- Issue: GRAAAAAA-2247
-- Created: 2026-05-17

-- 1. Enums für primary_qualification
DO $$ BEGIN
  CREATE TYPE primary_qualification_type AS ENUM (
    'pflegefachkraft',
    'pflegehilfskraft',
    'pflegeassistent',
    'auszubildende',
    'honorarkraft',
    'sonstige'
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- 2. Enums für qualification_category
DO $$ BEGIN
  CREATE TYPE qualification_category_type AS ENUM (
    'berufsabschluss',
    'zusatzqualifikation',
    'fortbildung',
    'impfnachweis',
    'sprachnachweis'
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- 3. Enum für impf_typ (Impfnachweis-Typen)
DO $$ BEGIN
  CREATE TYPE impf_typ_type AS ENUM (
    'covid',
    'hepatitis_b',
    'masern',
    'tuberkulose',
    'influenza'
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- 4. Enum für driver_license_class
DO $$ BEGIN
  CREATE TYPE driver_license_class_type AS ENUM (
    'none',
    'b',
    'be',
    'c1',
    'c1e'
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- 5. Neue Spalten für staff Tabelle
ALTER TABLE staff
  ADD COLUMN IF NOT EXISTS primary_qualification primary_qualification_type DEFAULT 'pflegehilfskraft',
  ADD COLUMN IF NOT EXISTS driver_license_class driver_license_class_type DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS home_latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS home_longitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS languages TEXT[],
  ADD COLUMN IF NOT EXISTS self_service_pin_hash TEXT;

-- 6. Neue Spalten für staff_qualifications Tabelle
ALTER TABLE staff_qualifications
  ADD COLUMN IF NOT EXISTS qualification_category qualification_category_type DEFAULT 'berufsabschluss',
  ADD COLUMN IF NOT EXISTS impf_typ impf_typ_type,
  ADD COLUMN IF NOT EXISTS expiry_date DATE;

-- Indexe für bessere Performance
CREATE INDEX IF NOT EXISTS IF NOT EXISTS staff_qualifications_category_idx ON staff_qualifications (qualification_category);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS staff_qualifications_expiry_idx ON staff_qualifications (expiry_date);
