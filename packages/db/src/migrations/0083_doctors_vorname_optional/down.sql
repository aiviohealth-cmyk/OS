-- Rollback: Re-add NOT NULL constraints (will fail if NULL values exist)
-- Issue: GRAAAAAA-11305

BEGIN;

-- First update any NULL values to empty string
UPDATE doctors SET vorname = '' WHERE vorname IS NULL;
UPDATE doctors SET titel = '' WHERE titel IS NULL;

-- Re-add constraints
ALTER TABLE doctors ALTER COLUMN vorname SET NOT NULL;
ALTER TABLE doctors ALTER COLUMN titel SET NOT NULL;

COMMIT;
