-- Migration 0086: Add salutation column to patients table
-- Issue: GRAAAAAA-2645 — Anrede+Geschlecht Auto-Sync
-- Adds salutation enum type and column to patients table
-- Also ensures staff table has the enum type (already exists from 0074)

-- Create enum type if not exists
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'salutation_type') THEN
    CREATE TYPE salutation_type AS ENUM ('herr', 'frau', 'divers', 'keine_angabe');
  END IF;
END $$;

-- Add salutation column to patients table
ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS salutation salutation_type DEFAULT 'keine_angabe';

-- Note: Backfill script will populate salutation from gender for existing records
-- male -> herr, female -> frau, other -> divers/keine_angabe
