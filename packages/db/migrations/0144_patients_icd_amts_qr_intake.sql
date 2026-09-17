-- GRAAAAAA-879 / GRAAAAAA-725: Extend patients with ICD diagnoses, AMTS medications, prescription metadata
-- Enables QR intake (Verordnung + Medikationsplan) to persist structured clinical data

ALTER TABLE "patients"
  ADD COLUMN "icd_diagnosen" jsonb,
  ADD COLUMN "verordnung_meta" jsonb,
  ADD COLUMN "medikamente" jsonb;--> statement-breakpoint
