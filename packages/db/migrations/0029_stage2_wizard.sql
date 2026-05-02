-- Onboarding 2.0 Phase 4 — Stage-2-Wizard
-- Adds company_onboarding_wizard table and onboarding_completed_at to tenants

-- ───────────────────────────────────────────────────────────────────────────────
-- tenants: add onboarding_completed_at
-- ───────────────────────────────────────────────────────────────────────────────

ALTER TABLE "tenants"
  ADD COLUMN "onboarding_completed_at" TIMESTAMPTZ;
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- company_onboarding_wizard
-- One row per tenant — stores HKP, IK, Bankdaten, Mitarbeiter, QM wizard state.
-- Not RLS-scoped: written by the API layer after identity check.
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TABLE "company_onboarding_wizard" (
  "id"                     TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id"              TEXT NOT NULL UNIQUE REFERENCES tenants(id) ON DELETE CASCADE,
  "hkp_number"             TEXT,
  "institutionskennzeichen" TEXT,
  "bank_details"           JSONB,
  "staff"                  JSONB,
  "qm_settings"            JSONB,
  "completed_steps"        JSONB NOT NULL DEFAULT '[]'::jsonb,
  "created_at"             TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at"             TIMESTAMPTZ NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX "wizard_tenant_id"
  ON "company_onboarding_wizard" ("tenant_id");
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- RLS: grant tenant-scoped access so existing RLS policies don't interfere.
-- The wizard table is NOT row-scoped itself (one row per tenant); access is
-- controlled at the API layer by matching the JWT tenantId to the path param.
-- ───────────────────────────────────────────────────────────────────────────────

ALTER TABLE "company_onboarding_wizard" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

CREATE POLICY "wizard_tenant_isolation"
  ON "company_onboarding_wizard"
  USING (
    "tenant_id" = current_setting('app.current_tenant_id', true)
  );
--> statement-breakpoint
