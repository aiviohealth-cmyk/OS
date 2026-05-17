-- Migration 0074: Doctors schema (doctors, patient_doctors tables)
-- Issue: GRAAAAAA-2366

BEGIN;

-- Doctors table (already exists in schema, ensure it's created)
CREATE TABLE IF NOT EXISTS doctors (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  lanr TEXT,
  nachname TEXT NOT NULL,
  vorname TEXT NOT NULL,
  fachgebiet TEXT,
  strasse TEXT,
  plz TEXT,
  ort TEXT,
  telefon TEXT,
  fax TEXT,
  bsnr TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_doctors_tenant_id ON doctors(tenant_id);
CREATE INDEX IF NOT EXISTS idx_doctors_lanr ON doctors(lanr);
CREATE INDEX IF NOT EXISTS idx_doctors_nachname ON doctors(nachname);
CREATE INDEX IF NOT EXISTS idx_doctors_vorname ON doctors(vorname);

-- Patient-Doctors join table
CREATE TABLE IF NOT EXISTS patient_doctors (
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  is_hausarzt BOOLEAN NOT NULL DEFAULT FALSE,
  gueltig_von DATE,
  gueltig_bis DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  CONSTRAINT patient_doctors_unique UNIQUE (patient_id, doctor_id)
);

CREATE INDEX IF NOT EXISTS idx_patient_doctors_patient_id ON patient_doctors(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_doctors_doctor_id ON patient_doctors(doctor_id);
CREATE INDEX IF NOT EXISTS idx_patient_doctors_tenant_id ON patient_doctors(tenant_id);

COMMIT;
