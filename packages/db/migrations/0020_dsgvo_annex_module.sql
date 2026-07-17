-- DSGVO Annex consent signing and audit trail
-- Adds annex timestamp fields to contracts and a full audit log table

DO $$ BEGIN CREATE TYPE "public"."annex_type" AS ENUM('A', 'B', 'C', 'D'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN CREATE TYPE "public"."annex_action" AS ENUM('signed', 'revoked', 'acknowledged'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint

ALTER TABLE "contracts"
  ADD COLUMN IF NOT EXISTS "annex_a_signed_at" timestamp with time zone,
  ADD COLUMN IF NOT EXISTS "annex_b_signed_at" timestamp with time zone,
  ADD COLUMN IF NOT EXISTS "annex_c_signed_at" timestamp with time zone,
  ADD COLUMN IF NOT EXISTS "annex_d_acknowledged_at" timestamp with time zone;--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "annex_audit_log" (
  "id" text PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "contract_id" text NOT NULL REFERENCES "contracts"("id") ON DELETE CASCADE,
  "patient_id" text NOT NULL REFERENCES "patients"("id") ON DELETE CASCADE,
  "annex_type" "annex_type" NOT NULL,
  "action" "annex_action" NOT NULL,
  "device_id" text,
  "ip_address" varchar(45),
  "actor_user_id" text REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "annex_audit_log_contract_id_idx" ON "annex_audit_log" ("contract_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "annex_audit_log_patient_id_idx" ON "annex_audit_log" ("patient_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "annex_audit_log_tenant_id_idx" ON "annex_audit_log" ("tenant_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "annex_audit_log_created_at_idx" ON "annex_audit_log" ("created_at");--> statement-breakpoint
