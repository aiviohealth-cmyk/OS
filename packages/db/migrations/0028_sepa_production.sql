-- Onboarding 2.0 Phase 3 — SEPA-Lastschriftmandat + Production-Tenant-Provisioning
-- migration 0028

-- ───────────────────────────────────────────────────────────────────────────────
-- ENUMs
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TYPE "sepa_mandate_status" AS ENUM (
  'pending',
  'confirmed',
  'cancelled',
  'failed'
);
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- sepa_mandates
-- Tracks Stripe SetupIntents and SEPA mandate lifecycle per onboarding session.
-- Not tenant-scoped — created before a production tenant exists.
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TABLE "sepa_mandates" (
  "id"                       TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  "session_id"               TEXT NOT NULL REFERENCES onboarding_sessions(id) ON DELETE CASCADE,
  "stripe_setup_intent_id"   TEXT NOT NULL UNIQUE,
  "stripe_customer_id"       TEXT NOT NULL,
  "stripe_mandate_id"        TEXT,
  "stripe_payment_method_id" TEXT,
  "status"                   sepa_mandate_status NOT NULL DEFAULT 'pending',
  "iban_last4"               VARCHAR(4),
  "account_holder_name"      VARCHAR(255),
  "confirmed_at"             TIMESTAMPTZ,
  "failed_at"                TIMESTAMPTZ,
  "cancelled_at"             TIMESTAMPTZ,
  "cancellation_reason"      TEXT,
  "created_at"               TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at"               TIMESTAMPTZ NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX "sepa_mandates_session_id"
  ON "sepa_mandates" ("session_id");
--> statement-breakpoint

CREATE INDEX "sepa_mandates_stripe_setup_intent_id"
  ON "sepa_mandates" ("stripe_setup_intent_id");
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- stripe_webhook_events
-- Idempotency log — ensures each Stripe event is processed exactly once.
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TABLE "stripe_webhook_events" (
  "id"               TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  "stripe_event_id"  TEXT NOT NULL UNIQUE,
  "type"             TEXT NOT NULL,
  "payload"          JSONB NOT NULL,
  "processed_at"     TIMESTAMPTZ,
  "processing_error" TEXT,
  "created_at"       TIMESTAMPTZ NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX "stripe_webhook_events_type"
  ON "stripe_webhook_events" ("type");
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- onboarding_sessions — extend status domain
-- The text 'status' column already accepts any value, no DDL change needed.
-- New statuses used in code: 'sepa_pending', 'production_provisioning',
-- 'production_provisioned'.
-- ───────────────────────────────────────────────────────────────────────────────
