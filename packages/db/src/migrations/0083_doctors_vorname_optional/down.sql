-- Rollback: Re-add NOT NULL constraint to vorname, drop titel column
-- Issue: GRAAAAAA-11305

BEGIN;

-- First update any NULL values to empty string
UPDATE doctors SET vorname = '' WHERE vorname IS NULL;

-- Re-add NOT NULL constraint on vorname
ALTER TABLE doctors ALTER COLUMN vorname SET NOT NULL;

-- Drop titel column that was added in this migration
ALTER TABLE doctors DROP COLUMN IF EXISTS titel;

COMMIT;
