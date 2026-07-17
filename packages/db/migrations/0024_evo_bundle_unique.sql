-- Prevent duplicate eVO records when a FHIR Bundle is retransmitted via a new
-- KIM message (e.g. gateway retry after a 5xx). Without this constraint a
-- retransmission creates a second evo_verordnungen row for the same bundle,
-- which would cause double-billing.

DO $$ BEGIN
CREATE UNIQUE INDEX IF NOT EXISTS "evo_verordnungen_bundle_uniq"
  ON "evo_verordnungen" ("tenant_id", "fhir_bundle_id")
  WHERE "fhir_bundle_id" IS NOT NULL;
EXCEPTION WHEN others THEN null;
END $$;
