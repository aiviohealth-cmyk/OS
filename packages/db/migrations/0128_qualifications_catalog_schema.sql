-- Migration 0128: Qualifications catalog schema (qualifications + employee_qualifications)
-- Required by 0129_employee_qualification_documents which references employee_qualifications
-- Source: packages/db/src/migrations/0084_qualifications_katalog/up.sql (GRAAAAAA-12356)

DO $$ BEGIN
  CREATE TYPE "bundesland_type" AS ENUM (
    'BW', 'BY', 'BE', 'BB', 'HB', 'HH', 'HE', 'MV',
    'NI', 'NW', 'RP', 'SL', 'SN', 'ST', 'SH', 'TH'
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "qualification_category_type" AS ENUM (
    'berufsabschluss',
    'zusatzqualifikation',
    'fortbildung',
    'basiskompetenzen',
    'spezialkompetenzen'
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- If qualification_category_type already existed (from migration 0074 without basiskompetenzen/spezialkompetenzen),
-- the CREATE above silently skips. Ensure the values exist via ADD VALUE IF NOT EXISTS.
ALTER TYPE qualification_category_type ADD VALUE IF NOT EXISTS 'basiskompetenzen';
ALTER TYPE qualification_category_type ADD VALUE IF NOT EXISTS 'spezialkompetenzen';

CREATE TABLE IF NOT EXISTS "qualifications" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid(),
  "bundesland" "bundesland_type" NOT NULL,
  "name" varchar(255) NOT NULL,
  "description" text,
  "category" "qualification_category_type" NOT NULL DEFAULT 'berufsabschluss',
  "recommended_vollkostensatz_eur_per_hour" integer,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "idx_qualifications_bundesland" ON "qualifications" ("bundesland");
CREATE INDEX IF NOT EXISTS "idx_qualifications_category" ON "qualifications" ("category");
CREATE INDEX IF NOT EXISTS "idx_qualifications_name" ON "qualifications" ("name");

CREATE TABLE IF NOT EXISTS "employee_qualifications" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "staff_id" text NOT NULL REFERENCES "staff"("id") ON DELETE CASCADE,
  "qualification_id" text NOT NULL REFERENCES "qualifications"("id") ON DELETE CASCADE,
  "issued_at" date,
  "expires_at" date,
  "certificate_storage_key" text,
  "notes" text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "idx_employee_qualifications_tenant" ON "employee_qualifications" ("tenant_id");
CREATE INDEX IF NOT EXISTS "idx_employee_qualifications_staff" ON "employee_qualifications" ("staff_id");
CREATE INDEX IF NOT EXISTS "idx_employee_qualifications_qualification" ON "employee_qualifications" ("qualification_id");
CREATE INDEX IF NOT EXISTS "idx_employee_qualifications_expires" ON "employee_qualifications" ("expires_at");
