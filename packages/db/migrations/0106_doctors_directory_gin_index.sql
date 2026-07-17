--- Add GIN-indexed tsvector column for full-text search on doctors_directory
--- Supports sub-second search on 500k+ entries with German language config

-- Add search_vector column
ALTER TABLE "doctors_directory" ADD COLUMN IF NOT EXISTS "search_vector" tsvector;

-- Create GIN index for fast full-text search
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "doctors_directory_gin_idx"
  ON "doctors_directory" USING GIN("search_vector");

-- Create trigger function to keep search_vector updated automatically
CREATE OR REPLACE FUNCTION update_doctors_directory_search_vector()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('german', COALESCE(NEW.nachname, '')), 'A') ||
    setweight(to_tsvector('german', COALESCE(NEW.vorname, '')), 'B') ||
    setweight(to_tsvector('german', COALESCE(NEW.fachgebiet, '')), 'C') ||
    setweight(to_tsvector('simple', COALESCE(NEW.city, '')), 'C') ||
    setweight(to_tsvector('simple', COALESCE(NEW.postal_code, '')), 'D');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS doctors_directory_search_vector_trigger ON "doctors_directory";
CREATE TRIGGER doctors_directory_search_vector_trigger
  BEFORE INSERT OR UPDATE ON "doctors_directory"
  FOR EACH ROW EXECUTE FUNCTION update_doctors_directory_search_vector();

-- Backfill existing rows
UPDATE "doctors_directory" SET
  search_vector =
    setweight(to_tsvector('german', COALESCE(nachname, '')), 'A') ||
    setweight(to_tsvector('german', COALESCE(vorname, '')), 'B') ||
    setweight(to_tsvector('german', COALESCE(fachgebiet, '')), 'C') ||
    setweight(to_tsvector('simple', COALESCE(city, '')), 'C') ||
    setweight(to_tsvector('simple', COALESCE(postal_code, '')), 'D');
