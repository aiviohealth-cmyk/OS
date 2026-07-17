-- Migration: Dienstplanung Self-Service + Employee Documents
-- GRAAAAAA-732: Employee Self-Service, private appointments, staff documents

-- employee_doc_type enum
DO $$ BEGIN
  CREATE TYPE employee_doc_type AS ENUM ('arbeitsvertrag', 'lohnabrechnung', 'bescheinigung', 'other');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- employee_documents: per-staff documents (Arbeitsvertrag, Lohnabrechnungen, Bescheinigungen)
CREATE TABLE IF NOT EXISTS employee_documents (
  id            TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  staff_id      TEXT NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  doc_type      employee_doc_type NOT NULL,
  file_name     VARCHAR(255) NOT NULL,
  s3_key        TEXT NOT NULL,
  content_type  VARCHAR(100) NOT NULL DEFAULT 'application/pdf',
  file_size_bytes INTEGER,
  uploaded_by   TEXT,
  year          INTEGER,
  month         INTEGER,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_employee_documents_tenant_staff
  ON employee_documents(tenant_id, staff_id);

-- Row-level security: only same-tenant access
ALTER TABLE employee_documents ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY employee_documents_tenant_isolation
    ON employee_documents
    USING (tenant_id = current_setting('app.tenant_id', true));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- private_appointments: staff-private calendar entries (blocked to admin)
CREATE TABLE IF NOT EXISTS private_appointments (
  id                TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  staff_id          TEXT NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  appointment_date  VARCHAR(10) NOT NULL,
  start_time        VARCHAR(5),
  end_time          VARCHAR(5),
  all_day           BOOLEAN NOT NULL DEFAULT FALSE,
  title             TEXT,
  note              TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_private_appointments_tenant_staff
  ON private_appointments(tenant_id, staff_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_private_appointments_date
  ON private_appointments(tenant_id, appointment_date);

ALTER TABLE private_appointments ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY private_appointments_tenant_isolation
    ON private_appointments
    USING (tenant_id = current_setting('app.tenant_id', true));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Add self_service_pin_hash to staff
ALTER TABLE staff
  ADD COLUMN IF NOT EXISTS self_service_pin_hash TEXT;

-- Add Self-Service settings to tenant_config
ALTER TABLE tenant_config
  ADD COLUMN IF NOT EXISTS self_service_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS availability_feature_enabled BOOLEAN NOT NULL DEFAULT TRUE;
