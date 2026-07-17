-- Migration 0135: employee_documents — nullable qualification_id FK (GRAAAAAA-12880)

ALTER TABLE employee_documents
  ADD COLUMN IF NOT EXISTS qualification_id text REFERENCES employee_qualifications(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS IF NOT EXISTS employee_documents_qualification_id_idx
  ON employee_documents (qualification_id)
  WHERE qualification_id IS NOT NULL;
