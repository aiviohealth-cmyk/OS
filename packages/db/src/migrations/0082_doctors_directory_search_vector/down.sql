-- Migration 0082: Doctors Directory Full-Text Search - Rollback
-- Issue: GRAAAAAA-7588

-- Drop GIN index
DROP INDEX IF EXISTS doctors_directory_search_vector_gin_idx;

-- Drop search_vector column (note: DROP COLUMN for generated columns requires CASCADE)
ALTER TABLE doctors_directory DROP COLUMN IF EXISTS search_vector;
