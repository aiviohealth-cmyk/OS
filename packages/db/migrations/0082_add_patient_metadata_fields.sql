-- Add missing patient fields for better data capture
ALTER TABLE patients ADD COLUMN IF NOT EXISTS schluessel_nummer text;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS sprach_präferenz text DEFAULT 'de';
ALTER TABLE patients ADD COLUMN IF NOT EXISTS besuchs_hinweise text;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS diagnoses jsonb;

-- Create index for schluessel_nummer lookups
CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_patients_schluessel_nummer ON patients(schluessel_nummer);
