ALTER TABLE patient_care_periods ADD COLUMN IF NOT EXISTS tenant_id text;
UPDATE patient_care_periods SET tenant_id = (SELECT id FROM tenants LIMIT 1) WHERE tenant_id IS NULL;
ALTER TABLE patient_care_periods ALTER COLUMN tenant_id SET NOT NULL;
ALTER TABLE patient_care_periods DROP CONSTRAINT IF EXISTS patient_care_periods_tenant_id_fkey;
ALTER TABLE patient_care_periods ADD CONSTRAINT patient_care_periods_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
