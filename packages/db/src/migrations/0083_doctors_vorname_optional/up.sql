-- Migration 0083: Make doctors.vorname and doctors.titel optional (remove NOT NULL)
-- Issue: GRAAAAAA-11305
-- Root cause: Directory data may not have vorname/titel, but DB constraint rejected saves

BEGIN;

-- Remove NOT NULL constraint from vorname
ALTER TABLE doctors ALTER COLUMN vorname DROP NOT NULL;

-- Remove NOT NULL constraint from titel (for consistency)
ALTER TABLE doctors ALTER COLUMN titel DROP NOT NULL;

COMMIT;
