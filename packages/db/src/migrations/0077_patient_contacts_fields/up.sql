-- Migration 0077: Patient Contacts Address and Marker Fields + Patient Kostentraeger Selbstanteil
-- Erstellt: 2026-06-26
-- Issue: GRAAAAAA-8746
-- Rollback: 0077_patient_contacts_fields/down.sql

-- 1. Neue Spalten für patient_contacts Tabelle (Adresse + Marker-Felder)
ALTER TABLE patient_contacts
  ADD COLUMN IF NOT EXISTS street varchar(255),
  ADD COLUMN IF NOT EXISTS postal_code varchar(10),
  ADD COLUMN IF NOT EXISTS city varchar(100),
  ADD COLUMN IF NOT EXISTS is_emergency_contact boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_legal_guardian boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS has_power_of_attorney boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_billing_recipient boolean DEFAULT false;

-- 2. Neue Spalte für patients Tabelle (Kostentraeger Selbstanteil)
ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS kostentraeger_selbstanteil boolean DEFAULT false NOT NULL;

-- Index für bessere Abfragen
CREATE INDEX IF NOT EXISTS patient_contacts_patient_idx ON patient_contacts (patient_id);
CREATE INDEX IF NOT EXISTS patient_contacts_is_emergency_idx ON patient_contacts (is_emergency_contact);
CREATE INDEX IF NOT EXISTS patient_contacts_is_legal_guardian_idx ON patient_contacts (is_legal_guardian);
