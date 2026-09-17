-- Migration 0145: Alter staff.primary_qualification column type from enum to text
-- GRAAAAAA-14991: Allow storing catalog codes (PFK, PH LG1, etc.) instead of enum values
--
-- The old column used the implicit staff_primary_qualification enum (dropped in a
-- previous migration). This migration ensures the column is text and the data is
-- properly migrated to catalog codes.

-- First ensure the column is text (handles both enum and existing text cases)
DO $$ BEGIN
  ALTER TABLE staff ALTER COLUMN primary_qualification TYPE text;
EXCEPTION
  WHEN others THEN
    -- If already text, the ALTER TYPE is a no-op
END $$;

-- Remove old default
ALTER TABLE staff ALTER COLUMN primary_qualification DROP DEFAULT;

-- Migrate enum values to catalog codes
UPDATE staff SET primary_qualification = 'PFK' WHERE primary_qualification = 'pflegefachkraft';
UPDATE staff SET primary_qualification = 'PH LG1' WHERE primary_qualification = 'pflegehilfskraft';
UPDATE staff SET primary_qualification = 'PA' WHERE primary_qualification = 'pflegeassistent';
UPDATE staff SET primary_qualification = 'AUS' WHERE primary_qualification = 'auszubildende';
UPDATE staff SET primary_qualification = 'PK' WHERE primary_qualification = 'honorarkraft';
UPDATE staff SET primary_qualification = 'KEINE' WHERE primary_qualification = 'sonstige';

-- Set new default
ALTER TABLE staff ALTER COLUMN primary_qualification SET DEFAULT 'KEINE';

COMMENT ON COLUMN staff.primary_qualification IS 'Primary qualification (SGB XI LK-Abrechnung) — stored as catalog code (e.g. PFK, PH LG1, PA, AUS, HWK, BK, PK)';

-- Clean up: 0144 created primary_qualification_text which is unnecessary
-- since this migration alters primary_qualification to text directly.
DO $$ BEGIN
  ALTER TABLE staff DROP COLUMN IF EXISTS primary_qualification_text;
EXCEPTION WHEN undefined_column THEN null;
END $$;
