-- Migration: Patient Kostenträger Junction Table (GRAAAAAA-1781)
-- Creates junction table for 1:N relationship between patients and kostentraeger

-- Create sgb_type enum if not exists (may already exist from previous migrations)
DO $$ BEGIN
  CREATE TYPE "public"."sgb_type" AS ENUM('XI', 'V', 'XII', 'IX', 'privat');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- ───────────────────────────────────────────────────────────────────────────────
-- patient_kostentraeger junction table
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "patient_kostentraeger" (
  "patient_id"           TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  "kostentraeger_id"     TEXT NOT NULL REFERENCES kostentraeger(id) ON DELETE CASCADE,
  "sgb_type"             sgb_type NOT NULL,
  "is_primary"           BOOLEAN NOT NULL DEFAULT false,
  "valid_from"           DATE NOT NULL,
  "valid_to"             DATE,
  "versicherten_nummer"  TEXT,
  "genehmigungsnummer"   TEXT,
  "created_at"           TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at"           TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY ("patient_id", "kostentraeger_id", "valid_from")
);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "patient_kostentraeger_patient_id_idx"
  ON "patient_kostentraeger" ("patient_id");

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "patient_kostentraeger_kostentraeger_id_idx"
  ON "patient_kostentraeger" ("kostentraeger_id");

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "patient_kostentraeger_valid_from_idx"
  ON "patient_kostentraeger" ("valid_from");

-- RLS: Enable row level security
ALTER TABLE "patient_kostentraeger" ENABLE ROW LEVEL SECURITY;

-- RLS Policy: tenant isolation via patient
DO $$ BEGIN
  CREATE POLICY "patient_kostentraeger_tenant_isolation"
    ON "patient_kostentraeger"
    USING (
      EXISTS (
        SELECT 1 FROM patients
        WHERE patients.id = patient_kostentraeger.patient_id
        AND patients.tenant_id = current_setting('app.current_tenant_id', true)
      )
    );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- ───────────────────────────────────────────────────────────────────────────────
-- Data Migration: migrate existing patients.kostentraeger_id data
-- ───────────────────────────────────────────────────────────────────────────────

INSERT INTO "patient_kostentraeger" (
  "patient_id",
  "kostentraeger_id",
  "sgb_type",
  "is_primary",
  "valid_from"
)
SELECT 
  p.id as "patient_id",
  p.kostentraeger_id as "kostentraeger_id",
  'XI' as "sgb_type",  -- Default to SGB XI for migrated data
  true as "is_primary",
  CURRENT_DATE as "valid_from"
FROM "patients" p
WHERE p.kostentraeger_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 
    FROM "patient_kostentraeger" pk 
    WHERE pk.patient_id = p.id
  );

-- Note: patients.kostentraeger_id is deprecated but kept for backward compatibility
-- New code should use patient_kostentraeger junction table
