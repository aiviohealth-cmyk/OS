-- Rollback Migration 0076: Staff Vollkostensatz-Felder
-- Issue: GRAAAAAA-2343

-- Spalten entfernen
ALTER TABLE staff
  DROP COLUMN IF EXISTS salutation,
  DROP COLUMN IF EXISTS mobile_phone,
  DROP COLUMN IF EXISTS emergency_contact,
  DROP COLUMN IF EXISTS tax_id,
  DROP COLUMN IF EXISTS social_security_number,
  DROP COLUMN IF EXISTS tax_class,
  DROP COLUMN IF EXISTS religious_affiliation,
  DROP COLUMN IF EXISTS health_insurance,
  DROP COLUMN IF EXISTS iban,
  DROP COLUMN IF EXISTS bic,
  DROP COLUMN IF EXISTS gross_salary_cents;

-- Enums entfernen (falls nicht anderweitig verwendet)
DROP TYPE IF EXISTS salutation_type;
DROP TYPE IF EXISTS tax_class_type;
DROP TYPE IF EXISTS religious_affiliation_type;

-- Index entfernen
DROP INDEX IF EXISTS staff_tenant_idx;
