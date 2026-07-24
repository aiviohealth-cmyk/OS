-- Migration 0138: Add is_system column to qualifications catalog
-- GRAAAAAA-13437: Qualifikationen Backend — Normalisierung, Schema, is_system, Katalog-Seed
-- Purpose: Mark catalog qualifications as system-managed (read-only for name/bundesland fields)

ALTER TABLE qualifications
  ADD COLUMN IF NOT EXISTS is_system boolean NOT NULL DEFAULT false;

-- All existing catalog entries in the qualifications table were seeded via migrations.
-- Mark all existing rows as system qualifications to protect name/bundesland from tenant modifications.
UPDATE qualifications SET is_system = true WHERE is_system = false;

CREATE INDEX IF NOT EXISTS idx_qualifications_is_system ON qualifications (is_system);

COMMENT ON COLUMN qualifications.is_system IS 'If true, name and bundesland are read-only (system catalog). Kostensatz can still be updated.';