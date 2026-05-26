-- Fix caregiver_education.client_id FK: should reference patients(id), not patient_assessments(id)
-- Idempotent: handles case where table does not exist (skipped migration) or FK already exists
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'caregiver_education'
      AND constraint_name = 'caregiver_education_client_id_patient_assessments_id_fk'
  ) THEN
    ALTER TABLE "caregiver_education" DROP CONSTRAINT "caregiver_education_client_id_patient_assessments_id_fk";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'caregiver_education'
  ) THEN
    BEGIN
      ALTER TABLE "caregiver_education" ADD CONSTRAINT "caregiver_education_client_id_patients_id_fk"
        FOREIGN KEY ("client_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN null;
    END;
  END IF;
END $$;
