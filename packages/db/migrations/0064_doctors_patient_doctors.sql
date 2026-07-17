-- Migration: Doctors and Patient-Doctor Relations (GRAAAAAA-1990)
-- Creates doctors table and patient_doctors join table

-- ───────────────────────────────────────────────────────────────────────────────
-- doctors: Hausärzte and other doctors linked to a tenant
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "doctors" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  "lanr" TEXT,
  "nachname" TEXT NOT NULL,
  "vorname" TEXT NOT NULL,
  "fachgebiet" TEXT,
  "strasse" TEXT,
  "plz" TEXT,
  "ort" TEXT,
  "telefon" TEXT,
  "fax" TEXT,
  "bsnr" TEXT,
  "created_at" TIMESTAMP NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMP NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "doctors_tenant_id_idx"
  ON "doctors" ("tenant_id");
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- patient_doctors: Assignment of doctors to patients (many-to-many)
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "patient_doctors" (
  "patient_id" TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  "doctor_id" TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  "tenant_id" TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  "is_hausarzt" BOOLEAN NOT NULL DEFAULT false,
  "gueltig_von" DATE,
  "gueltig_bis" DATE,
  "created_at" TIMESTAMP NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
  CONSTRAINT "patient_doctors_unique" UNIQUE ("patient_id", "doctor_id")
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "patient_doctors_patient_id_idx"
  ON "patient_doctors" ("patient_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "patient_doctors_doctor_id_idx"
  ON "patient_doctors" ("doctor_id");
--> statement-breakpoint
