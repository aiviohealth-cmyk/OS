-- Patient Documents Module
-- Stores documents for patients (KV, Arztbriefe, Bescheide, Pflegeplanung, etc.)

-- Document type enum
DO $$ BEGIN
  CREATE TYPE "patient_document_type" AS ENUM (
    'kv',
    'arztbrief',
    'bescheid',
    'pflegeplanung',
    'sonstiges'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Patient documents table
CREATE TABLE IF NOT EXISTS patient_documents (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  document_type patient_document_type NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  storage_key TEXT NOT NULL,
  mime_type VARCHAR(127) NOT NULL,
  size_bytes INTEGER NOT NULL,
  version_number INTEGER NOT NULL DEFAULT 1,
  uploaded_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  superseded_at TIMESTAMPTZ
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS IF NOT EXISTS patient_documents_tenant_id_idx ON patient_documents(tenant_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS patient_documents_patient_id_idx ON patient_documents(patient_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS patient_documents_document_type_idx ON patient_documents(document_type);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS patient_documents_created_at_idx ON patient_documents(created_at);

-- RLS: Multi-tenant isolation
ALTER TABLE patient_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_isolation_policy ON patient_documents;
CREATE POLICY tenant_isolation_policy ON patient_documents
  USING (tenant_id = current_setting('app.tenant_id', false));

