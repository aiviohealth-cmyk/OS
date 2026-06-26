-- Rollback Migration 0077: Patient Contacts Address and Marker Fields + Patient Kostentraeger Selbstanteil
-- Issue: GRAAAAAA-8746

-- 1. Spalten aus patient_contacts entfernen
ALTER TABLE patient_contacts
  DROP COLUMN IF EXISTS street,
  DROP COLUMN IF EXISTS postal_code,
  DROP COLUMN IF EXISTS city,
  DROP COLUMN IF EXISTS is_emergency_contact,
  DROP COLUMN IF EXISTS is_legal_guardian,
  DROP COLUMN IF EXISTS has_power_of_attorney,
  DROP COLUMN IF EXISTS is_billing_recipient;

-- 2. Spalte aus patients entfernen
ALTER TABLE patients
  DROP COLUMN IF EXISTS kostentraeger_selbstanteil;

-- Index entfernen
DROP INDEX IF EXISTS patient_contacts_patient_idx;
DROP INDEX IF EXISTS patient_contacts_is_emergency_idx;
DROP INDEX IF EXISTS patient_contacts_is_legal_guardian_idx;
