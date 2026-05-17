-- Migration 0072: 6 MUSS-Felder Mitarbeiterstammdaten
-- Erstellt: 2026-05-17
-- Issue: GRAAAAAA-2247

-- 1. Enums für primary_qualification
CREATE TYPE IF NOT EXISTS primary_qualification_type AS ENUM (
  'pflegefachkraft',
  'pflegehilfskraft',
  'pflegeassistent',
  'auszubildende',
  'honorarkraft',
  'sonstige'
);

-- 2. Enums für qualification_category
CREATE TYPE IF NOT EXISTS qualification_category_type AS ENUM (
  'berufsabschluss',
  'zusatzqualifikation',
  'fortbildung',
  'impfnachweis',
  'sprachnachweis'
);

-- 3. Enum für impf_typ (Impfnachweis-Typen)
CREATE TYPE IF NOT EXISTS impf_typ_type AS ENUM (
  'covid',
  'hepatitis_b',
  'masern',
  'tuberkulose',
  'influenza'
);

-- 4. Enum für driver_license_class
CREATE TYPE IF NOT EXISTS driver_license_class_type AS ENUM (
  'none',
  'b',
  'be',
  'c1',
  'c1e'
);

-- 5. Neue Spalten für staff Tabelle
ALTER TABLE staff
  ADD COLUMN IF NOT EXISTS primary_qualification primary_qualification_type DEFAULT 'pflegehilfskraft',
  ADD COLUMN IF NOT EXISTS driver_license_class driver_license_class_type DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS home_latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS home_longitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS languages TEXT[];

-- 6. Neue Spalten für staff_qualifications Tabelle
ALTER TABLE staff_qualifications
  ADD COLUMN IF NOT EXISTS qualification_category qualification_category_type DEFAULT 'berufsabschluss',
  ADD COLUMN IF NOT EXISTS impf_typ impf_typ_type,
  ADD COLUMN IF NOT EXISTS expiry_date DATE;

-- Indexe für bessere Performance
CREATE INDEX IF NOT EXISTS staff_qualifications_category_idx ON staff_qualifications (qualification_category);
CREATE INDEX IF NOT EXISTS staff_qualifications_expiry_idx ON staff_qualifications (expiry_date);
