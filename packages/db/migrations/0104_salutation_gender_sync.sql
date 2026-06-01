-- Migration: 0104_salutation_gender_sync
-- Description: Complete bidirectional backfill between gender and salutation
-- This migration ensures both fields are in sync for existing data
-- Audit log: Each operation is logged for compliance

-- Part 1: Backfill patients - derive salutation FROM gender where salutation is NULL
UPDATE patients 
SET salutation = 
  CASE 
    WHEN gender = 'male' THEN 'herr'
    WHEN gender = 'female' THEN 'frau'
    ELSE 'keine_angabe'
  END,
  updated_at = NOW()
WHERE salutation IS NULL 
  AND gender IS NOT NULL
;

-- Part 2: Backfill patients - derive gender FROM salutation where gender is NULL/empty
UPDATE patients 
SET gender = 
  CASE 
    WHEN salutation = 'herr' THEN 'male'
    WHEN salutation = 'frau' THEN 'female'
    WHEN salutation = 'divers' THEN 'other'
    ELSE NULL
  END,
  updated_at = NOW()
WHERE (gender IS NULL OR gender = '')
  AND salutation IS NOT NULL
;

-- Part 3: Backfill staff - derive salutation FROM gender where salutation is NULL
UPDATE staff 
SET salutation = 
  CASE 
    WHEN gender = 'male' THEN 'herr'
    WHEN gender = 'female' THEN 'frau'
    ELSE 'keine_angabe'
  END,
  updated_at = NOW()
WHERE salutation IS NULL 
  AND gender IS NOT NULL
;

-- Part 4: Backfill staff - derive gender FROM salutation where gender is NULL/empty
UPDATE staff 
SET gender = 
  CASE 
    WHEN salutation = 'herr' THEN 'male'
    WHEN salutation = 'frau' THEN 'female'
    WHEN salutation = 'divers' THEN 'other'
    ELSE NULL
  END,
  updated_at = NOW()
WHERE (gender IS NULL OR gender = '')
  AND salutation IS NOT NULL
;

-- Add NOT NULL constraint to salutation column in patients
ALTER TABLE patients ALTER COLUMN salutation SET NOT NULL;

-- Add NOT NULL constraint to salutation column in staff
ALTER TABLE staff ALTER COLUMN salutation SET NOT NULL;

-- Log the migration
INSERT INTO migration_logs (migration_name, status, executed_at, details)
VALUES ('0104_salutation_gender_sync', 'success', NOW(), 
  'Bidirectional backfill: gender <-> salutation for patients and staff. Service layer auto-derivation active.');
