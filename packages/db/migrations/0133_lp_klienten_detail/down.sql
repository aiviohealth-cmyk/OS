-- Migration 0133_lp_klienten_detail.sql (DOWN)
-- Related issue: GRAAAAAA-12841

-- Drop index
DROP INDEX IF EXISTS idx_lp_positionen_einsatz_id;

-- Remove columns
ALTER TABLE leistungsplanung_positionen 
DROP COLUMN IF EXISTS leistungsplanung_einsatz_id;

ALTER TABLE leistungsplanung_einsaetze 
DROP COLUMN IF EXISTS name;

ALTER TABLE leistungsplanung_blocks 
DROP COLUMN IF EXISTS tageszeit;

-- Note: We don't drop the tageszeit enum type to avoid breaking existing data
