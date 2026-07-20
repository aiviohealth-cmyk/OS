-- Create billing module enums
CREATE TYPE "public"."billing_period_status" AS ENUM('open', 'closed', 'submitted', 'accepted', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."service_record_status" AS ENUM('draft', 'confirmed', 'billed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."billing_claim_status" AS ENUM('draft', 'validated', 'submitted', 'accepted', 'rejected', 'corrected');--> statement-breakpoint
CREATE TYPE "public"."plausibility_severity" AS ENUM('error', 'warning', 'info');--> statement-breakpoint

-- Create billing_periods table
CREATE TABLE IF NOT EXISTS "billing_periods" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" text NOT NULL,
	"year" integer NOT NULL,
	"month" integer NOT NULL,
	"status" "billing_period_status" NOT NULL DEFAULT 'open',
	"closed_at" timestamp with time zone,
	"submitted_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL DEFAULT now(),
	"updated_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

ALTER TABLE "billing_periods" ADD CONSTRAINT billing_periods_tenant_id_fk FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade;--> statement-breakpoint
ALTER TABLE "billing_periods" ADD CONSTRAINT billing_periods_unique_per_tenant UNIQUE("tenant_id", "year", "month");--> statement-breakpoint

-- Create service_records table
CREATE TABLE IF NOT EXISTS "service_records" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"staff_id" text NOT NULL,
	"visit_id" text,
	"lk_id" text NOT NULL,
	"performed_at" timestamp with time zone NOT NULL,
	"quantity" integer NOT NULL DEFAULT 1,
	"status" "service_record_status" NOT NULL DEFAULT 'draft',
	"confirmed_by_staff_id" text,
	"confirmed_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL DEFAULT now(),
	"updated_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

ALTER TABLE "service_records" ADD CONSTRAINT service_records_tenant_id_fk FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade;--> statement-breakpoint
ALTER TABLE "service_records" ADD CONSTRAINT service_records_patient_id_fk FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE restrict;--> statement-breakpoint
ALTER TABLE "service_records" ADD CONSTRAINT service_records_staff_id_fk FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE restrict;--> statement-breakpoint
ALTER TABLE "service_records" ADD CONSTRAINT service_records_lk_id_fk FOREIGN KEY ("lk_id") REFERENCES "leistungskomplexe"("id") ON DELETE restrict;--> statement-breakpoint
ALTER TABLE "service_records" ADD CONSTRAINT service_records_confirmed_by_staff_id_fk FOREIGN KEY ("confirmed_by_staff_id") REFERENCES "staff"("id") ON DELETE set null;--> statement-breakpoint

-- Create dta_files table
CREATE TABLE IF NOT EXISTS "dta_files" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" text NOT NULL,
	"billing_period_id" text NOT NULL,
	"kostentraeger_ik" text NOT NULL,
	"format" text NOT NULL DEFAULT 'SGB5_302',
	"content" bytea,
	"checksum" text NOT NULL,
	"file_size_bytes" integer,
	"generated_at" timestamp with time zone NOT NULL DEFAULT now(),
	"created_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

ALTER TABLE "dta_files" ADD CONSTRAINT dta_files_tenant_id_fk FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade;--> statement-breakpoint
ALTER TABLE "dta_files" ADD CONSTRAINT dta_files_billing_period_id_fk FOREIGN KEY ("billing_period_id") REFERENCES "billing_periods"("id") ON DELETE restrict;--> statement-breakpoint

-- Create billing_claims table
CREATE TABLE IF NOT EXISTS "billing_claims" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" text NOT NULL,
	"billing_period_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"kostentraeger_ik" text NOT NULL,
	"kostentraeger_name" text NOT NULL,
	"total_cents" integer NOT NULL,
	"status" "billing_claim_status" NOT NULL DEFAULT 'draft',
	"dta_file_id" text,
	"submitted_at" timestamp with time zone,
	"response_at" timestamp with time zone,
	"rejection_reason" text,
	"created_at" timestamp with time zone NOT NULL DEFAULT now(),
	"updated_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

ALTER TABLE "billing_claims" ADD CONSTRAINT billing_claims_tenant_id_fk FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade;--> statement-breakpoint
ALTER TABLE "billing_claims" ADD CONSTRAINT billing_claims_billing_period_id_fk FOREIGN KEY ("billing_period_id") REFERENCES "billing_periods"("id") ON DELETE restrict;--> statement-breakpoint
ALTER TABLE "billing_claims" ADD CONSTRAINT billing_claims_patient_id_fk FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE restrict;--> statement-breakpoint
ALTER TABLE "billing_claims" ADD CONSTRAINT billing_claims_dta_file_id_fk FOREIGN KEY ("dta_file_id") REFERENCES "dta_files"("id") ON DELETE set null;--> statement-breakpoint

-- Create billing_positions table
CREATE TABLE IF NOT EXISTS "billing_positions" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"claim_id" text NOT NULL,
	"service_record_id" text NOT NULL,
	"lk_id" text NOT NULL,
	"quantity" integer NOT NULL,
	"unit_cents" integer NOT NULL,
	"total_cents" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

ALTER TABLE "billing_positions" ADD CONSTRAINT billing_positions_claim_id_fk FOREIGN KEY ("claim_id") REFERENCES "billing_claims"("id") ON DELETE cascade;--> statement-breakpoint
ALTER TABLE "billing_positions" ADD CONSTRAINT billing_positions_service_record_id_fk FOREIGN KEY ("service_record_id") REFERENCES "service_records"("id") ON DELETE restrict;--> statement-breakpoint
ALTER TABLE "billing_positions" ADD CONSTRAINT billing_positions_lk_id_fk FOREIGN KEY ("lk_id") REFERENCES "leistungskomplexe"("id") ON DELETE restrict;--> statement-breakpoint

-- Create plausibility_results table
CREATE TABLE IF NOT EXISTS "plausibility_results" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"claim_id" text NOT NULL,
	"rule_id" text NOT NULL,
	"severity" "plausibility_severity" NOT NULL,
	"message" text NOT NULL,
	"affected_positions" jsonb,
	"resolved_at" timestamp with time zone,
	"resolved_by_user_id" text,
	"override_reason" text,
	"created_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

ALTER TABLE "plausibility_results" ADD CONSTRAINT plausibility_results_claim_id_fk FOREIGN KEY ("claim_id") REFERENCES "billing_claims"("id") ON DELETE cascade;--> statement-breakpoint

-- Create rule_engine_configs table
CREATE TABLE IF NOT EXISTS "rule_engine_configs" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bundesland" text NOT NULL,
	"version" text NOT NULL,
	"effective_from" timestamp with time zone NOT NULL,
	"rules" jsonb NOT NULL,
	"is_active" boolean NOT NULL DEFAULT false,
	"created_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

ALTER TABLE "rule_engine_configs" ADD CONSTRAINT rule_engine_configs_unique_per_version UNIQUE("bundesland", "version");--> statement-breakpoint

-- Enable RLS (Row-Level Security) on all billing tables
ALTER TABLE "billing_periods" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "service_records" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "billing_claims" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "billing_positions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "dta_files" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "plausibility_results" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

-- RLS Policies for billing_periods
CREATE POLICY "billing_periods_rls_select" ON "billing_periods" FOR SELECT
	USING ("tenant_id" = current_setting('app.tenant_id', false));--> statement-breakpoint
CREATE POLICY "billing_periods_rls_insert" ON "billing_periods" FOR INSERT
	WITH CHECK ("tenant_id" = current_setting('app.tenant_id', false));--> statement-breakpoint
CREATE POLICY "billing_periods_rls_update" ON "billing_periods" FOR UPDATE
	USING ("tenant_id" = current_setting('app.tenant_id', false));--> statement-breakpoint

-- RLS Policies for service_records
CREATE POLICY "service_records_rls_select" ON "service_records" FOR SELECT
	USING ("tenant_id" = current_setting('app.tenant_id', false));--> statement-breakpoint
CREATE POLICY "service_records_rls_insert" ON "service_records" FOR INSERT
	WITH CHECK ("tenant_id" = current_setting('app.tenant_id', false));--> statement-breakpoint
CREATE POLICY "service_records_rls_update" ON "service_records" FOR UPDATE
	USING ("tenant_id" = current_setting('app.tenant_id', false));--> statement-breakpoint

-- RLS Policies for billing_claims
CREATE POLICY "billing_claims_rls_select" ON "billing_claims" FOR SELECT
	USING ("tenant_id" = current_setting('app.tenant_id', false));--> statement-breakpoint
CREATE POLICY "billing_claims_rls_insert" ON "billing_claims" FOR INSERT
	WITH CHECK ("tenant_id" = current_setting('app.tenant_id', false));--> statement-breakpoint
CREATE POLICY "billing_claims_rls_update" ON "billing_claims" FOR UPDATE
	USING ("tenant_id" = current_setting('app.tenant_id', false));--> statement-breakpoint

-- RLS Policies for billing_positions
CREATE POLICY "billing_positions_rls_select" ON "billing_positions" FOR SELECT
	USING (EXISTS (
		SELECT 1 FROM "billing_claims"
		WHERE "billing_claims"."id" = "billing_positions"."claim_id"
		AND "billing_claims"."tenant_id" = current_setting('app.tenant_id', false)
	));--> statement-breakpoint
CREATE POLICY "billing_positions_rls_insert" ON "billing_positions" FOR INSERT
	WITH CHECK (EXISTS (
		SELECT 1 FROM "billing_claims"
		WHERE "billing_claims"."id" = "billing_positions"."claim_id"
		AND "billing_claims"."tenant_id" = current_setting('app.tenant_id', false)
	));--> statement-breakpoint

-- RLS Policies for dta_files
CREATE POLICY "dta_files_rls_select" ON "dta_files" FOR SELECT
	USING ("tenant_id" = current_setting('app.tenant_id', false));--> statement-breakpoint
CREATE POLICY "dta_files_rls_insert" ON "dta_files" FOR INSERT
	WITH CHECK ("tenant_id" = current_setting('app.tenant_id', false));--> statement-breakpoint

-- RLS Policies for plausibility_results
CREATE POLICY "plausibility_results_rls_select" ON "plausibility_results" FOR SELECT
	USING (EXISTS (
		SELECT 1 FROM "billing_claims"
		WHERE "billing_claims"."id" = "plausibility_results"."claim_id"
		AND "billing_claims"."tenant_id" = current_setting('app.tenant_id', false)
	));--> statement-breakpoint

-- Create leistungskomplex_preise table (kostentraeger-specific pricing)
CREATE TABLE IF NOT EXISTS "leistungskomplex_preise" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lk_id" text NOT NULL,
	"kostentraeger_ik" text NOT NULL,
	"preise_cents" integer NOT NULL,
	"effective_from" date NOT NULL,
	"effective_to" date
);--> statement-breakpoint

ALTER TABLE "leistungskomplex_preise" ADD CONSTRAINT leistungskomplex_preise_lk_id_fk FOREIGN KEY ("lk_id") REFERENCES "leistungskomplexe"("id") ON DELETE cascade;--> statement-breakpoint
