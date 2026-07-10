-- Migration 0083: Make doctors.vorname optional, add titel column
-- Issue: GRAAAAAA-11305
-- Root cause: Directory data may not have vorname/titel, but DB constraint rejected saves

BEGIN;

-- Remove NOT NULL constraint from vorname
ALTER TABLE doctors ALTER COLUMN vorname DROP NOT NULL;

-- Add titel column (did not exist in original schema)
ALTER TABLE doctors ADD COLUMN IF NOT EXISTS titel TEXT;

COMMIT;
