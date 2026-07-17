-- Migration 0077: Staff Vollkostensatz-Felder (complete Lohnbuchhaltung)
-- Issue: GRAAAAAA-2343
-- Note: 0076 added hourly_rate + cost_center, this adds remaining 11 fields

-- 1. Create enums for staff payroll data
DO $$ BEGIN
  CREATE TYPE salutation_type AS ENUM ('herr', 'frau', 'divers', 'keine_angabe');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE tax_class_type AS ENUM ('1', '2', '3', '4', '5', '6');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE religious_affiliation_type AS ENUM ('none', 'roman_catholic', 'protestant', 'jewish', 'islamic', 'free_church', 'other');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. Add remaining columns to staff table
ALTER TABLE "staff"
ADD COLUMN IF NOT EXISTS "salutation" salutation_type DEFAULT 'keine_angabe',
ADD COLUMN IF NOT EXISTS "mobile_phone" varchar(20),
ADD COLUMN IF NOT EXISTS "emergency_contact" jsonb,
ADD COLUMN IF NOT EXISTS "tax_id" varchar(20),
ADD COLUMN IF NOT EXISTS "social_security_number" varchar(30),
ADD COLUMN IF NOT EXISTS "tax_class" tax_class_type,
ADD COLUMN IF NOT EXISTS "religious_affiliation" religious_affiliation_type DEFAULT 'none',
ADD COLUMN IF NOT EXISTS "health_insurance" varchar(100),
ADD COLUMN IF NOT EXISTS "iban" varchar(34),
ADD COLUMN IF NOT EXISTS "bic" varchar(11),
ADD COLUMN IF NOT EXISTS "gross_salary_cents" integer;

-- 3. Index for tenant isolation
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "staff_tenant_idx" ON "staff" ("tenant_id");
