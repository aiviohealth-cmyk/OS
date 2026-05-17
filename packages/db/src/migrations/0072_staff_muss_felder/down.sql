-- Migration 0072: Rollback
-- Erstellt: 2026-05-17
-- Issue: GRAAAAAA-2247

-- Indexe entfernen
DROP INDEX IF EXISTS staff_qualifications_category_idx;
DROP INDEX IF EXISTS staff_qualifications_expiry_idx;

-- Spalten aus staff_qualifications entfernen
ALTER TABLE staff_qualifications
  DROP COLUMN IF EXISTS qualification_category,
  DROP COLUMN IF EXISTS impf_typ,
  DROP COLUMN IF EXISTS expiry_date;

-- Spalten aus staff entfernen
ALTER TABLE staff
  DROP COLUMN IF EXISTS primary_qualification,
  DROP COLUMN IF EXISTS driver_license_class,
  DROP COLUMN IF EXISTS home_latitude,
  DROP COLUMN IF EXISTS home_longitude,
  DROP COLUMN IF EXISTS languages;

-- Enums entfernen (falls keine anderen Abhängigkeiten)
DROP TYPE IF EXISTS primary_qualification_type;
DROP TYPE IF EXISTS qualification_category_type;
DROP TYPE IF EXISTS impf_typ_type;
DROP TYPE IF EXISTS driver_license_class_type;
