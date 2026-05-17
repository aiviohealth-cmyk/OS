ALTER TABLE patient_care_periods ADD COLUMN tenant_id text NOT NULL DEFAULT current_setting('app.current_tenant', true);
ALTER TABLE patient_care_periods ALTER COLUMN tenant_id DROP DEFAULT;
ALTER TABLE patient_care_periods ADD CONSTRAINT patient_care_periods_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
