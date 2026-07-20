-- Migration: 0132_patient_mandant_transfers
-- Audit table for patient mandant (Holding) transfers

CREATE TABLE IF NOT EXISTS patient_mandant_transfers (
  id              TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id      TEXT NOT NULL REFERENCES patients(id),
  from_mandant_id TEXT NOT NULL REFERENCES tenants(id),
  to_mandant_id   TEXT NOT NULL REFERENCES tenants(id),
  reason          TEXT,
  transferred_by  TEXT NOT NULL REFERENCES users(id),
  transferred_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_patient_mandant_transfers_patient_id
  ON patient_mandant_transfers(patient_id);

CREATE INDEX IF NOT EXISTS idx_patient_mandant_transfers_transferred_at
  ON patient_mandant_transfers(transferred_at DESC);
