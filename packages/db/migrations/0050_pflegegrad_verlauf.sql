CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS "pflegegrad_verlauf" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id TEXT NOT NULL REFERENCES "public"."patients"("id") ON DELETE CASCADE,
  pflege_grad "public"."pflege_grad" NOT NULL,
  gueltig_ab DATE NOT NULL,
  gueltig_bis DATE NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT no_overlap EXCLUDE USING gist (
    patient_id WITH =,
    daterange(gueltig_ab, gueltig_bis, '[)') WITH &&
  )
);
CREATE INDEX IF NOT EXISTS idx_pflegegrad_verlauf_patient_date ON "pflegegrad_verlauf"(patient_id, gueltig_ab DESC);