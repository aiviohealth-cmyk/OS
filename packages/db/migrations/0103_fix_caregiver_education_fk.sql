-- Fix caregiver_education.client_id FK: should reference patients(id), not patient_assessments(id)
ALTER TABLE "caregiver_education" DROP CONSTRAINT IF EXISTS "caregiver_education_client_id_patient_assessments_id_fk";
--> statement-breakpoint
ALTER TABLE "caregiver_education" ADD CONSTRAINT "caregiver_education_client_id_patients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;
