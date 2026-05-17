ALTER TABLE patient_care_periods DROP CONSTRAINT IF EXISTS patient_care_periods_tenant_id_fkey;
ALTER TABLE patient_care_periods DROP COLUMN tenant_id;
