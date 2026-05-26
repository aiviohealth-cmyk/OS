-- Add new assessment types to enum
DO $$ BEGIN
  ALTER TYPE "patient_assessment_type" ADD VALUE 'sturzrisiko';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TYPE "patient_assessment_type" ADD VALUE 'bmi';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TYPE "patient_assessment_type" ADD VALUE 'mini_cog';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Add interval_days column
ALTER TABLE "patient_assessments" ADD COLUMN IF NOT EXISTS "interval_days" numeric(5, 0);
