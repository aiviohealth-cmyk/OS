-- Vital Sign Thresholds (GRAAAAAA-349) — migration 0012
-- Per-patient configurable alert thresholds for vital signs

CREATE TABLE IF NOT EXISTS "vital_sign_thresholds" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "patient_id" text NOT NULL REFERENCES "patients"("id") ON DELETE CASCADE,
  "metric" text NOT NULL,
  "min_value" numeric(7,2),
  "max_value" numeric(7,2),
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE("patient_id", "metric")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "vital_sign_thresholds_tenant_idx" ON "vital_sign_thresholds" ("tenant_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "vital_sign_thresholds_patient_idx" ON "vital_sign_thresholds" ("patient_id");
--> statement-breakpoint

ALTER TABLE "vital_sign_thresholds" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "tenant_isolation" ON "vital_sign_thresholds"
  USING (tenant_id = current_setting('app.tenant_id'));
EXCEPTION WHEN others THEN null;
END $$;