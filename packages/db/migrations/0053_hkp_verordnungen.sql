-- HKP-Verordnungen according to §37 SGB V
-- Migration: 0053_hkp_verordnungen.sql
-- Parent: GRAAAAAA-1812

CREATE TABLE IF NOT EXISTS hkp_verordnungen (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  arzt_id TEXT,
  verordnungsdatum DATE NOT NULL,
  icd10_codes TEXT[] NOT NULL DEFAULT '{}',
  laufzeit_von DATE NOT NULL,
  laufzeit_bis DATE NOT NULL,
  leistungsart TEXT NOT NULL,
  genehmigung_status TEXT NOT NULL DEFAULT 'ausstehend',
  genehmigung_datum DATE,
  notizen TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_genehmigung_status CHECK (genehmigung_status IN ('ausstehend', 'genehmigt', 'abgelehnt')),
  CONSTRAINT chk_laufzeit CHECK (laufzeit_bis > laufzeit_von)
);

-- RLS Policy
ALTER TABLE hkp_verordnungen ENABLE ROW LEVEL SECURITY;
CREATE POLICY "hkp_verordnungen_tenant_isolation"
  ON hkp_verordnungen FOR ALL
  USING (tenant_id = current_setting('app.current_tenant_id', true));

-- Indexes
CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_hkp_verordnungen_patient ON hkp_verordnungen(patient_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_hkp_verordnungen_tenant ON hkp_verordnungen(tenant_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_hkp_verordnungen_arzt ON hkp_verordnungen(arzt_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_hkp_verordnungen_status ON hkp_verordnungen(genehmigung_status);
