-- Migration 0079: Add HKP fields to patients table
-- Erstellt: 2026-05-25
-- Issue: GRAAAAAA-2861
-- Purpose: Add HKP status tracking for Überleitungsmanagement

-- HKP-Status Enum
CREATE TYPE IF NOT EXISTS hkp_status AS ENUM (
  'active',      -- HKP-Verordnung ist aktiv
  'expired',     -- HKP-Verordnung ist abgelaufen
  'expiring_soon', -- HKP-Verordnung läuft bald ab (≤14 Tage)
  'none'         -- Keine HKP-Verordnung vorhanden
);

-- Patienten-Tabelle um HKP-Felder erweitern
ALTER TABLE patients 
  ADD COLUMN IF NOT EXISTS hkp_status hkp_status,
  ADD COLUMN IF NOT EXISTS hkp_expiry_date date;

-- Index für HKP expiry (für Alert-System)
CREATE INDEX IF NOT EXISTS patients_hkp_expiry_idx 
  ON patients (hkp_expiry_date) 
  WHERE hkp_expiry_date IS NOT NULL;

-- Kommentar
COMMENT ON COLUMN patients.hkp_status IS 'HKP-Verordnung Status: active, expired, expiring_soon, none';
COMMENT ON COLUMN patients.hkp_expiry_date IS 'Datum an dem die HKP-Verordnung abläuft';
