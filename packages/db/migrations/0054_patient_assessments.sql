CREATE TABLE IF NOT EXISTS "patient_assessments" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL REFERENCES "public"."tenants"("id") ON DELETE CASCADE,
  patient_id TEXT NOT NULL REFERENCES "public"."patients"("id") ON DELETE CASCADE,
  assessment_type TEXT NOT NULL CHECK (assessment_type IN ('barthel', 'nrs', 'braden')),
  assessment_datum DATE NOT NULL DEFAULT CURRENT_DATE,
  score_total NUMERIC NOT NULL,
  scores_detail JSONB NOT NULL DEFAULT '{}',
  bewertet_von TEXT,
  notizen TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_patient_assessments_lookup ON "patient_assessments"(tenant_id, patient_id, assessment_type, assessment_datum DESC);
