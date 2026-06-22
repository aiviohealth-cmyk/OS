-- Migration 0082: Doctors Directory Full-Text Search Support
-- Erstellt: 2026-06-22
-- Issue: GRAAAAAA-7588
-- Rollback: 0082_doctors_directory_search_vector/down.sql

-- Add search_vector column to doctors_directory
ALTER TABLE doctors_directory
ADD COLUMN IF NOT EXISTS search_vector tsvector GENERATED ALWAYS AS (
  to_tsvector('german',
    coalesce(nachname, '') || ' ' ||
    coalesce(vorname, '') || ' ' ||
    coalesce(fachgebiet, '') || ' ' ||
    coalesce(city, '') || ' ' ||
    coalesce(postal_code, '')
  )
) STORED;

-- Create GIN index for full-text search
CREATE INDEX IF NOT EXISTS doctors_directory_search_vector_gin_idx
ON doctors_directory USING GIN(search_vector);
