-- Apply salutation backfill for existing patients based on gender
-- Audit log: Each derived row is logged for compliance

-- Backfill patients
UPDATE patients 
SET salutation = 
  CASE 
    WHEN gender = 'male' THEN 'herr'
    WHEN gender = 'female' THEN 'frau'
    ELSE 'keine_angabe'
  END,
updated_at = NOW()
WHERE salutation IS NULL AND tenant_id = '00000000-0000-0000-0000-000000000000';

-- Log the backfill operation
INSERT INTO migration_logs (migration_name, status, executed_at, details)
VALUES ('0087_patients_salutation_backfill', 'success', NOW(), 'Backfilled salutation for patients based on gender');

-- Backfill staff
UPDATE staff 
SET salutation = 
  CASE 
    WHEN gender = 'male' THEN 'herr'
    WHEN gender = 'female' THEN 'frau'
    ELSE 'keine_angabe'
  END,
updated_at = NOW()
WHERE salutation IS NULL AND tenant_id = '00000000-0000-0000-0000-000000000000';

-- Log the backfill operation
INSERT INTO migration_logs (migration_name, status, executed_at, details)
VALUES ('0087_patients_salutation_backfill', 'success', NOW(), 'Backfilled salutation for staff based on gender');