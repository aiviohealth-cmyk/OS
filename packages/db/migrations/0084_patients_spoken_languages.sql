-- Migration 0084: Add spoken_languages to patients table
-- Issue: GRAAAAAA-2476
-- Purpose: Match staff.languages functionality for patients (Klienten-Stammdaten)
-- Same language list as user management (de, tr, ru, ar, pl, en, ro, uk, sr, vi, fa, sq, pt, es, el, it)

ALTER TABLE "patients"
  ADD COLUMN IF NOT EXISTS "spoken_languages" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Index for potential future filtering (optional, can be added later if needed)
-- CREATE INDEX IF NOT EXISTS "patients_spoken_languages_idx" ON "patients" USING GIN ("spoken_languages");
