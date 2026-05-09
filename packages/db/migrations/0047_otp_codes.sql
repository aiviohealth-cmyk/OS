-- OTP codes table for SMS-based phone number verification
-- Created as hotfix migration — otp_codes.ts schema was added without a corresponding migration

CREATE TABLE IF NOT EXISTS "otp_codes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "phone_number" varchar(20) NOT NULL,
  "tenant_id" uuid NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "code" varchar(60) NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "attempts" integer DEFAULT 0,
  "verified" boolean DEFAULT false,
  "created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "otp_codes_phone_number_idx" ON "otp_codes" ("phone_number");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "otp_codes_tenant_id_idx" ON "otp_codes" ("tenant_id");
