-- Migration 0123: Add praxis_name column + unique index on (tenant_id, lanr) for doctors
-- Context: Arzt-Speichern bug — prevents duplicate LANR per tenant, adds praxis name field
-- Related issues: GRAAAAAA-11853, GRAAAAAA-9206

ALTER TABLE doctors ADD COLUMN IF NOT EXISTS praxis_name TEXT;
ALTER TABLE doctors ADD COLUMN IF NOT EXISTS titel TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS IF NOT EXISTS doctors_tenant_lanr_unique
  ON doctors (tenant_id, lanr) WHERE lanr IS NOT NULL;