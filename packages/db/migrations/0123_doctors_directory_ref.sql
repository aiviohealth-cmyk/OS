-- Migration 0123_doctors_directory_ref.sql
-- Context: Add central_directory_id + copied_at tracking to tenant doctors table for Phase 3 Arztverzeichnis
-- Related issue: GRAAAAAA-11896

ALTER TABLE doctors ADD COLUMN IF NOT EXISTS central_directory_id text REFERENCES doctors_directory(id) ON DELETE SET NULL;
ALTER TABLE doctors ADD COLUMN IF NOT EXISTS copied_at timestamptz;

CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_doctors_central_directory_id ON doctors (central_directory_id) WHERE central_directory_id IS NOT NULL;