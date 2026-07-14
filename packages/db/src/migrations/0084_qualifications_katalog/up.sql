-- Migration 0084: Qualifikationskatalog für alle 16 Bundesländer
-- Issue: GRAAAAAA-12356
-- Purpose: Hardcodierten Qualifikationskatalog gemäß §132a Abs. 4 SGB V für alle Bundesländer
-- Reference: Rahmenverträge der Pflegekassen nach Bundesland

BEGIN;

-- Create enum types for qualifications (idempotent DO block — GRAAAAAA-4886 pattern)
DO $$ BEGIN
  CREATE TYPE "bundesland_type" AS ENUM (
    'BW', 'BY', 'BE', 'BB', 'HB', 'HH', 'HE', 'MV',
    'NI', 'NW', 'RP', 'SL', 'SN', 'ST', 'SH', 'TH'
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "qualification_category_type" AS ENUM (
    'berufsabschluss',
    'zusatzqualifikation',
    'fortbildung',
    'basiskompetenzen',
    'spezialkompetenzen'
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Create qualifications table (catalog of qualifications by state)
CREATE TABLE IF NOT EXISTS qualifications (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  bundesland bundesland_type NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  category qualification_category_type NOT NULL DEFAULT 'berufsabschluss',
  recommended_vollkostensatz_eur_per_hour INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create index on bundesland for faster lookups
CREATE INDEX IF NOT EXISTS idx_qualifications_bundesland ON qualifications(bundesland);
CREATE INDEX IF NOT EXISTS idx_qualifications_category ON qualifications(category);
CREATE INDEX IF NOT EXISTS idx_qualifications_name ON qualifications(name);

-- Create employee_qualifications table (linking staff to qualifications)
CREATE TABLE IF NOT EXISTS employee_qualifications (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  staff_id TEXT NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  qualification_id TEXT NOT NULL REFERENCES qualifications(id) ON DELETE CASCADE,
  issued_at DATE,
  expires_at DATE,
  certificate_storage_key TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for employee_qualifications
CREATE INDEX IF NOT EXISTS idx_employee_qualifications_tenant ON employee_qualifications(tenant_id);
CREATE INDEX IF NOT EXISTS idx_employee_qualifications_staff ON employee_qualifications(staff_id);
CREATE INDEX IF NOT EXISTS idx_employee_qualifications_qualification ON employee_qualifications(qualification_id);
CREATE INDEX IF NOT EXISTS idx_employee_qualifications_expires ON employee_qualifications(expires_at);

COMMIT;
