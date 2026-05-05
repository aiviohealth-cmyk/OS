-- SMS / OTP table for mobile-number signup verification
-- Stores one row per OTP send attempt; attempt_count tracks verify failures for lockout.

CREATE TABLE "sms" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" varchar(255) NOT NULL REFERENCES "tenants"("id"),
  "phone_number" text NOT NULL,
  "message" text NOT NULL,
  "status" varchar(50) NOT NULL DEFAULT 'pending',
  "otp_code" varchar(6),
  "otp_expires_at" timestamp with time zone,
  "attempt_count" integer NOT NULL DEFAULT 0,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

ALTER TABLE "sms" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

CREATE POLICY "rls_sms_select" ON "sms"
  FOR SELECT
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

CREATE POLICY "rls_sms_insert" ON "sms"
  FOR INSERT
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

CREATE POLICY "rls_sms_update" ON "sms"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

CREATE POLICY "rls_sms_delete" ON "sms"
  FOR DELETE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
