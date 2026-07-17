-- Migration 0129: Add employee_qualification_documents table
-- Add qualification documents tracking for §132a compliance

CREATE TABLE IF NOT EXISTS "employee_qualification_documents" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid(),
  "employee_qualification_id" text NOT NULL REFERENCES "employee_qualifications"("id") ON DELETE CASCADE,
  "storage_key" text NOT NULL,
  "filename" text NOT NULL,
  "mimetype" text,
  "uploaded_at" timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "employee_qualification_documents_employee_qualification_id_idx" 
ON "employee_qualification_documents" ("employee_qualification_id");
