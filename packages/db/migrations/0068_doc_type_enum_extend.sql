-- Extend doc_type enum with care report types (GRAAAAAA-1841)
DO $$ BEGIN
  ALTER TYPE "doc_type" ADD VALUE IF NOT EXISTS 'CARE_REPORT';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TYPE "doc_type" ADD VALUE IF NOT EXISTS 'FALL_REPORT';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TYPE "doc_type" ADD VALUE IF NOT EXISTS 'MEDICATION_ERROR_REPORT';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TYPE "doc_type" ADD VALUE IF NOT EXISTS 'DOCTOR_INFO';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
