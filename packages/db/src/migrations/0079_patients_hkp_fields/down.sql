-- Migration 0079: Rollback
-- Issue: GRAAAAAA-2861

-- Index entfernen
DROP INDEX IF EXISTS patients_hkp_expiry_idx;

-- Spalten entfernen
ALTER TABLE patients 
  DROP COLUMN IF EXISTS hkp_status,
  DROP COLUMN IF EXISTS hkp_expiry_date;

-- Enum entfernen (wenn nicht anderweitig verwendet)
DROP TYPE IF EXISTS hkp_status;
