-- Migration 0080: Repair staff missing columns (staging recovery)
-- Issue: GRAAAAAA-2386
-- Root cause: migrations 0074/0078/0079 were tracked as applied but ALTER TABLE
--             commands never executed on staging (migration pod timed out in PR #537 deploy).
-- This migration is fully idempotent — ADD COLUMN IF NOT EXISTS is safe to run multiple times.

-- Enums (idempotent — DO EXCEPTION pattern)
DO $$ BEGIN
  CREATE TYPE primary_qualification_type AS ENUM (
    'pflegefachkraft',
    'pflegehilfskraft',
    'pflegeassistent',
    'auszubildende',
    'honorarkraft',
    'sonstige'
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE qualification_category_type AS ENUM (
    'berufsabschluss',
    'zusatzqualifikation',
    'fortbildung',
    'impfnachweis',
    'sprachnachweis'
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE impf_typ_type AS ENUM (
    'covid',
    'hepatitis_b',
    'masern',
    'tuberkulose',
    'influenza'
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE driver_license_class_type AS ENUM (
    'none',
    'b',
    'be',
    'c1',
    'c1e'
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE salutation_type AS ENUM ('herr', 'frau', 'divers', 'keine_angabe');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE tax_class_type AS ENUM ('1', '2', '3', '4', '5', '6');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE religious_affiliation_type AS ENUM ('none', 'roman_catholic', 'protestant', 'jewish', 'islamic', 'free_church', 'other');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- From 0074: staff MUSS-Felder
ALTER TABLE "staff"
  ADD COLUMN IF NOT EXISTS "primary_qualification" primary_qualification_type DEFAULT 'pflegehilfskraft',
  ADD COLUMN IF NOT EXISTS "driver_license_class" driver_license_class_type DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS "home_latitude" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "home_longitude" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "languages" TEXT[],
  ADD COLUMN IF NOT EXISTS "self_service_pin_hash" TEXT;

-- From 0074: staff_qualifications extra columns
ALTER TABLE "staff_qualifications"
  ADD COLUMN IF NOT EXISTS "qualification_category" qualification_category_type DEFAULT 'berufsabschluss',
  ADD COLUMN IF NOT EXISTS "impf_typ" impf_typ_type,
  ADD COLUMN IF NOT EXISTS "expiry_date" DATE;

-- From 0078: hourly_rate + cost_center
ALTER TABLE "staff"
  ADD COLUMN IF NOT EXISTS "hourly_rate" numeric(10, 4),
  ADD COLUMN IF NOT EXISTS "cost_center" varchar(50);

-- From 0079: remaining payroll columns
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

-- Indexes (idempotent)
CREATE INDEX IF NOT EXISTS "staff_qualifications_category_idx" ON "staff_qualifications" ("qualification_category");
CREATE INDEX IF NOT EXISTS "staff_qualifications_expiry_idx" ON "staff_qualifications" ("expiry_date");
CREATE INDEX IF NOT EXISTS "staff_tenant_idx" ON "staff" ("tenant_id");
CREATE INDEX IF NOT EXISTS "staff_cost_center_idx" ON "staff" ("cost_center");
