-- GRAAAAAA-943: Add sub_tenants table and sub_tenant_id FK to patients, billing_claims, tours
-- sub_tenants was defined in schema but never migrated to DB
-- Using TEXT type for IDs consistent with existing tables (tenants.id is TEXT)

CREATE TABLE IF NOT EXISTS "sub_tenants" (
  "id"             text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id"      text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "name"           varchar(255) NOT NULL,
  "address"        jsonb,
  "contact_person" varchar(255),
  "phone_number"   varchar(20),
  "email"          varchar(255),
  "is_active"      boolean NOT NULL DEFAULT true,
  "is_draft"       boolean NOT NULL DEFAULT true,
  "created_at"     timestamp NOT NULL DEFAULT now(),
  "updated_at"     timestamp NOT NULL DEFAULT now()
);--> statement-breakpoint

-- Nullable: existing rows may not have a sub-tenant assignment yet
ALTER TABLE "patients"
  ADD COLUMN IF NOT EXISTS "sub_tenant_id" text REFERENCES "sub_tenants"("id") ON DELETE CASCADE;--> statement-breakpoint

ALTER TABLE "billing_claims"
  ADD COLUMN IF NOT EXISTS "sub_tenant_id" text REFERENCES "sub_tenants"("id") ON DELETE CASCADE;--> statement-breakpoint

ALTER TABLE "tours"
  ADD COLUMN IF NOT EXISTS "sub_tenant_id" text REFERENCES "sub_tenants"("id") ON DELETE CASCADE;--> statement-breakpoint
