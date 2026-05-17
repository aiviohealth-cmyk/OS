-- Migration 0076: Staff Vollkostensatz-Felder
-- Erstellt: 2026-05-17
-- Issue: GRAAAAAA-2343
-- Rollback: 0076_staff_vollkostensatz/down.sql

-- 1. Enums für Staff-Vollkostensatz
CREATE TYPE IF NOT EXISTS salutation_type AS ENUM ('herr', 'frau', 'divers', 'keine_angabe');
CREATE TYPE IF NOT EXISTS tax_class_type AS ENUM ('1', '2', '3', '4', '5', '6');
CREATE TYPE IF NOT EXISTS religious_affiliation_type AS ENUM ('none', 'roman_catholic', 'protestant', 'jewish', 'islamic', 'free_church', 'other');

-- 2. Neue Spalten für staff Tabelle (11 Felder Lohnbuchhaltung + Personaldaten)
ALTER TABLE staff
  ADD COLUMN IF NOT EXISTS salutation salutation_type DEFAULT 'keine_angabe',
  ADD COLUMN IF NOT EXISTS mobile_phone varchar(20),
  ADD COLUMN IF NOT EXISTS emergency_contact jsonb,
  ADD COLUMN IF NOT EXISTS tax_id varchar(20),
  ADD COLUMN IF NOT EXISTS social_security_number varchar(30),
  ADD COLUMN IF NOT EXISTS tax_class tax_class_type,
  ADD COLUMN IF NOT EXISTS religious_affiliation religious_affiliation_type DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS health_insurance varchar(100),
  ADD COLUMN IF NOT EXISTS iban varchar(34),
  ADD COLUMN IF NOT EXISTS bic varchar(11),
  ADD COLUMN IF NOT EXISTS gross_salary_cents integer;

-- Index für Tenant-Isolation (bereits vorhanden, aber sicherheitshalber)
CREATE INDEX IF NOT EXISTS staff_tenant_idx ON staff (tenant_id);
