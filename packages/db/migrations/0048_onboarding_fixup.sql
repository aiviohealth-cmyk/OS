-- Idempotent fixup: ensure onboarding schema and otp_codes exist.
-- Covers cases where 0029_stage2_wizard was rolled back due to policy creation
-- failure in CI environments where pg_stat_activity doesn't allow current_setting.

ALTER TABLE "tenants" ADD COLUMN IF NOT EXISTS "onboarding_completed_at" TIMESTAMPTZ;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "company_onboarding_wizard" (
  "id"                      TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id"               TEXT NOT NULL UNIQUE REFERENCES tenants(id) ON DELETE CASCADE,
  "hkp_number"              TEXT,
  "institutionskennzeichen" TEXT,
  "bank_details"            JSONB,
  "staff"                   JSONB,
  "qm_settings"             JSONB,
  "completed_steps"         JSONB NOT NULL DEFAULT '[]'::jsonb,
  "created_at"              TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at"              TIMESTAMPTZ NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "otp_codes" (
  "id"           uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "phone_number" varchar(20) NOT NULL,
  "tenant_id"    uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "code"         varchar(60) NOT NULL,
  "expires_at"   timestamptz NOT NULL,
  "attempts"     integer DEFAULT 0,
  "verified"     boolean DEFAULT false,
  "created_at"   timestamptz DEFAULT now()
);
