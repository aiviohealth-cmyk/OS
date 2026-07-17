-- Abrechnung 2.0: invoices, payments, bank_accounts, bank_transactions,
-- factoring_assignments, payment_matches, elnw_submissions
-- Also extends dunning_cases with nullable invoice_id FK.

-- ──────────────────────────────────────────────────────────
-- Enums
-- ──────────────────────────────────────────────────────────
DO $$ BEGIN
CREATE TYPE "public"."invoice_status" AS ENUM('open', 'partial', 'paid', 'overdue', 'written_off', 'factored');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
CREATE TYPE "public"."payment_source" AS ENUM('manual', 'open_banking');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
CREATE TYPE "public"."payment_match_status" AS ENUM('unmatched', 'matched', 'partial');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
CREATE TYPE "public"."match_type" AS ENUM('automatic', 'manual');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
CREATE TYPE "public"."bank_account_status" AS ENUM('active', 'disconnected', 'error');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
CREATE TYPE "public"."factoring_status" AS ENUM('assigned', 'paid_out', 'returned');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
CREATE TYPE "public"."elnw_submission_status" AS ENUM('pending', 'accepted', 'rejected', 'timeout');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

-- ──────────────────────────────────────────────────────────
-- invoices
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "invoices" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" text NOT NULL,
  "claim_id" text NOT NULL,
  "invoice_number" text NOT NULL,
  "invoice_date" date NOT NULL,
  "due_date_days" integer NOT NULL,
  "total_cents" integer NOT NULL,
  "paid_cents" integer NOT NULL DEFAULT 0,
  "status" "invoice_status" NOT NULL DEFAULT 'open',
  "factoring_assignment_id" text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "invoices_tenant_invoice_number_unique" UNIQUE ("tenant_id", "invoice_number")
);--> statement-breakpoint

DO $$ BEGIN
ALTER TABLE "invoices" ADD CONSTRAINT invoices_tenant_id_fk FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
ALTER TABLE "invoices" ADD CONSTRAINT invoices_claim_id_fk FOREIGN KEY ("claim_id") REFERENCES "billing_claims"("id") ON DELETE restrict;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "invoices_tenant_status_idx" ON "invoices" ("tenant_id", "status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "invoices_claim_id_idx" ON "invoices" ("claim_id");--> statement-breakpoint

-- ──────────────────────────────────────────────────────────
-- bank_accounts
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "bank_accounts" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" text NOT NULL,
  "provider_name" text NOT NULL,
  "external_account_id" text NOT NULL,
  "iban" text NOT NULL,
  "bic" text,
  "account_name" text NOT NULL,
  "last_sync_at" timestamp with time zone,
  "status" "bank_account_status" NOT NULL DEFAULT 'active',
  "access_token_encrypted" text NOT NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

DO $$ BEGIN
ALTER TABLE "bank_accounts" ADD CONSTRAINT bank_accounts_tenant_id_fk FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "bank_accounts_tenant_status_idx" ON "bank_accounts" ("tenant_id", "status");--> statement-breakpoint

-- ──────────────────────────────────────────────────────────
-- bank_transactions
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "bank_transactions" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" text NOT NULL,
  "bank_account_id" text NOT NULL,
  "external_transaction_id" text NOT NULL,
  "value_date" date NOT NULL,
  "booking_date" date NOT NULL,
  "amount_cents" integer NOT NULL,
  "purpose" text,
  "counterparty_name" text,
  "counterparty_iban" text,
  "imported_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "bank_transactions_account_external_unique" UNIQUE ("bank_account_id", "external_transaction_id")
);--> statement-breakpoint

DO $$ BEGIN
ALTER TABLE "bank_transactions" ADD CONSTRAINT bank_transactions_tenant_id_fk FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
ALTER TABLE "bank_transactions" ADD CONSTRAINT bank_transactions_bank_account_id_fk FOREIGN KEY ("bank_account_id") REFERENCES "bank_accounts"("id") ON DELETE cascade;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "bank_transactions_tenant_value_date_idx" ON "bank_transactions" ("tenant_id", "value_date" DESC);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "bank_transactions_account_booking_idx" ON "bank_transactions" ("bank_account_id", "booking_date" DESC);--> statement-breakpoint

-- ──────────────────────────────────────────────────────────
-- payments
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "payments" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" text NOT NULL,
  "source" "payment_source" NOT NULL,
  "bank_transaction_id" text,
  "amount_cents" integer NOT NULL,
  "payment_date" date NOT NULL,
  "sender_name" text,
  "sender_iban" text,
  "purpose" text,
  "match_status" "payment_match_status" NOT NULL DEFAULT 'unmatched',
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

DO $$ BEGIN
ALTER TABLE "payments" ADD CONSTRAINT payments_tenant_id_fk FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
ALTER TABLE "payments" ADD CONSTRAINT payments_bank_transaction_id_fk FOREIGN KEY ("bank_transaction_id") REFERENCES "bank_transactions"("id") ON DELETE set null;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "payments_tenant_match_status_idx" ON "payments" ("tenant_id", "match_status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "payments_tenant_payment_date_idx" ON "payments" ("tenant_id", "payment_date" DESC);--> statement-breakpoint

-- ──────────────────────────────────────────────────────────
-- factoring_assignments
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "factoring_assignments" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" text NOT NULL,
  "invoice_id" text NOT NULL,
  "provider_name" text NOT NULL,
  "assigned_at" timestamp with time zone NOT NULL DEFAULT now(),
  "payment_term_days" integer NOT NULL,
  "fee_percent" numeric(5, 2) NOT NULL,
  "fee_cents" integer NOT NULL,
  "expected_payout_date" date NOT NULL,
  "actual_payout_date" date,
  "status" "factoring_status" NOT NULL DEFAULT 'assigned'
);--> statement-breakpoint

DO $$ BEGIN
ALTER TABLE "factoring_assignments" ADD CONSTRAINT factoring_assignments_tenant_id_fk FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
ALTER TABLE "factoring_assignments" ADD CONSTRAINT factoring_assignments_invoice_id_fk FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE restrict;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "factoring_assignments_tenant_status_idx" ON "factoring_assignments" ("tenant_id", "status");--> statement-breakpoint

-- Complete circular ref: invoices.factoring_assignment_id → factoring_assignments
DO $$ BEGIN
ALTER TABLE "invoices" ADD CONSTRAINT invoices_factoring_assignment_id_fk FOREIGN KEY ("factoring_assignment_id") REFERENCES "factoring_assignments"("id") ON DELETE set null;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

-- ──────────────────────────────────────────────────────────
-- payment_matches
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "payment_matches" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" text NOT NULL,
  "payment_id" text NOT NULL,
  "invoice_id" text NOT NULL,
  "matched_cents" integer NOT NULL,
  "match_type" "match_type" NOT NULL,
  "confidence" real,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "created_by_user_id" text
);--> statement-breakpoint

DO $$ BEGIN
ALTER TABLE "payment_matches" ADD CONSTRAINT payment_matches_tenant_id_fk FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
ALTER TABLE "payment_matches" ADD CONSTRAINT payment_matches_payment_id_fk FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE cascade;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
ALTER TABLE "payment_matches" ADD CONSTRAINT payment_matches_invoice_id_fk FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE cascade;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "payment_matches_payment_id_idx" ON "payment_matches" ("payment_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "payment_matches_invoice_id_idx" ON "payment_matches" ("invoice_id");--> statement-breakpoint

-- ──────────────────────────────────────────────────────────
-- elnw_submissions
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "elnw_submissions" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" text NOT NULL,
  "billing_period_id" text NOT NULL,
  "claim_id" text NOT NULL,
  "clearinghouse" text NOT NULL,
  "submitted_at" timestamp with time zone NOT NULL DEFAULT now(),
  "status" "elnw_submission_status" NOT NULL DEFAULT 'pending',
  "reference_id" text,
  "xml_payload" text NOT NULL,
  "response_payload" text,
  "error_message" text
);--> statement-breakpoint

DO $$ BEGIN
ALTER TABLE "elnw_submissions" ADD CONSTRAINT elnw_submissions_tenant_id_fk FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
ALTER TABLE "elnw_submissions" ADD CONSTRAINT elnw_submissions_billing_period_id_fk FOREIGN KEY ("billing_period_id") REFERENCES "billing_periods"("id") ON DELETE restrict;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
ALTER TABLE "elnw_submissions" ADD CONSTRAINT elnw_submissions_claim_id_fk FOREIGN KEY ("claim_id") REFERENCES "billing_claims"("id") ON DELETE restrict;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "elnw_submissions_tenant_status_idx" ON "elnw_submissions" ("tenant_id", "status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "elnw_submissions_claim_id_idx" ON "elnw_submissions" ("claim_id");--> statement-breakpoint


-- ──────────────────────────────────────────────────────────
-- RLS policies (tenant isolation)
-- ──────────────────────────────────────────────────────────
ALTER TABLE "invoices" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$ BEGIN
CREATE POLICY "invoices_tenant_isolation" ON "invoices"
  USING (tenant_id = current_setting('app.tenant_id', false));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

ALTER TABLE "bank_accounts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$ BEGIN
CREATE POLICY "bank_accounts_tenant_isolation" ON "bank_accounts"
  USING (tenant_id = current_setting('app.tenant_id', false));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

ALTER TABLE "bank_transactions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$ BEGIN
CREATE POLICY "bank_transactions_tenant_isolation" ON "bank_transactions"
  USING (tenant_id = current_setting('app.tenant_id', false));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

ALTER TABLE "payments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$ BEGIN
CREATE POLICY "payments_tenant_isolation" ON "payments"
  USING (tenant_id = current_setting('app.tenant_id', false));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

ALTER TABLE "payment_matches" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$ BEGIN
CREATE POLICY "payment_matches_tenant_isolation" ON "payment_matches"
  USING (tenant_id = current_setting('app.tenant_id', false));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

ALTER TABLE "factoring_assignments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$ BEGIN
CREATE POLICY "factoring_assignments_tenant_isolation" ON "factoring_assignments"
  USING (tenant_id = current_setting('app.tenant_id', false));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

ALTER TABLE "elnw_submissions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$ BEGIN
CREATE POLICY "elnw_submissions_tenant_isolation" ON "elnw_submissions"
  USING (tenant_id = current_setting('app.tenant_id', false));
EXCEPTION WHEN others THEN null;
END $$;