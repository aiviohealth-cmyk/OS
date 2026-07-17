-- Migration 0052: Create aerzte and patient_arzt tables

-- Create aerzte table for shared doctors across clients
CREATE TABLE IF NOT EXISTS aerzte (
  id TEXT PRIMARY KEY DEFAULT (gen_random_uuid()),
  tenant_id TEXT NOT NULL,
  last_name TEXT NOT NULL,
  first_name TEXT NOT NULL,
  title TEXT,
  specialty TEXT,
  practice_name TEXT,
  address TEXT NOT NULL,
  phone TEXT NOT NULL,
  fax TEXT,
  email TEXT,
  lanr TEXT,
  is_shared BOOLEAN DEFAULT FALSE,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- Add RLS policy for tenant isolation
ALTER TABLE aerzte ENABLE ROW LEVEL SECURITY;

CREATE POLICY "aerzte_tenant_isolation"
  ON aerzte
  FOR ALL
  USING (tenant_id = current_setting('app.current_tenant')::uuid);

-- Create patient_arzt junction table for patient-doctor relationships
CREATE TABLE IF NOT EXISTS patient_arzt (
  id TEXT PRIMARY KEY DEFAULT (gen_random_uuid()),
  patient_id TEXT NOT NULL,
  arzt_id TEXT NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  relationship TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (arzt_id) REFERENCES aerzte(id) ON DELETE CASCADE,
  UNIQUE (patient_id, arzt_id)
);

-- Add RLS policy for tenant isolation
ALTER TABLE patient_arzt ENABLE ROW LEVEL SECURITY;

CREATE POLICY "patient_arzt_tenant_isolation"
  ON patient_arzt
  FOR ALL
  USING (
    EXISTS (SELECT 1 FROM patients WHERE patients.id = patient_arzt.patient_id AND patients.tenant_id = current_setting('app.current_tenant')::uuid)
    AND EXISTS (SELECT 1 FROM aerzte WHERE aerzte.id = patient_arzt.arzt_id AND aerzte.tenant_id = current_setting('app.current_tenant')::uuid)
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_aerzte_tenant_id ON aerzte(tenant_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_aerzte_lanr ON aerzte(lanr);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_patient_arzt_patient_id ON patient_arzt(patient_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_patient_arzt_arzt_id ON patient_arzt(arzt_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_patient_arzt_is_primary ON patient_arzt(is_primary);

-- Add comments for documentation
COMMENT ON TABLE aerzte IS 'Shared doctors across clients - can be linked to multiple patients';
COMMENT ON TABLE patient_arzt IS 'Junction table linking patients to doctors with relationship metadata';
COMMENT ON COLUMN patient_arzt.is_primary IS 'Flag to mark this doctor as the primary/Hausarzt for the patient';
COMMENT ON COLUMN aerzte.is_shared IS 'Flag to indicate if this doctor is from a central register (shared across organizations)';