-- Repair migration: patients columns from 0082_add_patient_metadata_fields
-- That migration's SQL was never applied on staging (hash was recorded without execution).
-- Using IF NOT EXISTS so this is safe to re-run on DBs that already have the columns.
ALTER TABLE patients ADD COLUMN IF NOT EXISTS schluessel_nummer text;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS "sprach_präferenz" text DEFAULT 'de';
ALTER TABLE patients ADD COLUMN IF NOT EXISTS besuchs_hinweise text;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS diagnoses jsonb;

CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_patients_schluessel_nummer ON patients(schluessel_nummer);
