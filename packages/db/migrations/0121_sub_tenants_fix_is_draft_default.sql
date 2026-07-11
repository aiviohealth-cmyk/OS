-- Migration 0121_sub_tenants_fix_is_draft_default.sql
-- Board-Direktive: Entwurfstatus vollständig verworfen (GRAAAAAA-11601)
-- Fixes: DB-level DEFAULT was still true after 0120 cleared existing records;
-- new records created via Drizzle ORM default also had isDraft=true.

-- Change DB-level column default to false
ALTER TABLE sub_tenants ALTER COLUMN is_draft SET DEFAULT false;

-- Clear any remaining draft records (idempotent)
UPDATE sub_tenants SET is_draft = false, updated_at = NOW() WHERE is_draft = true;
