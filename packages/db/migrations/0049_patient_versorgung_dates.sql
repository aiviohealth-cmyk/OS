-- Add versorgungsbeginn and versorgungsende to patients table
-- Migration for GRAAAAAA-1568

ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS versorgungsbeginn DATE,
  ADD COLUMN IF NOT EXISTS versorgungsende DATE;

-- Add indexes for date range queries (common in billing/eligibility checks)
CREATE INDEX IF NOT EXISTS IF NOT EXISTS patients_versorgungsbeginn_idx ON patients(versorgungsbeginn);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS patients_versorgungsende_idx ON patients(versorgungsende);
