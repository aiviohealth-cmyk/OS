-- Add missing patient geo, budget, and versorgung columns
-- These were expected by Drizzle schema but never applied to staging via journal.
-- Using IF NOT EXISTS so this is idempotent on DBs that already have the columns.
ALTER TABLE patients ADD COLUMN IF NOT EXISTS lat_microdeg integer;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS lng_microdeg integer;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS behandlungspflege_budget_cents integer;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS versorgungsbeginn date;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS versorgungsende date;
