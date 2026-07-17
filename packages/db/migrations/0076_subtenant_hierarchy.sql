-- Migration: 0072_subtenant_hierarchy
-- Issue: GRAAAAAA-2322
-- Description: Add sub_tenant_id and group_id hierarchy fields to users and vehicles tables

-- Add sub_tenant_id to users table (references sub_tenants)
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "sub_tenant_id" text REFERENCES "sub_tenants"("id") ON DELETE SET NULL;

-- Add index for faster hierarchy lookups
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_users_sub_tenant_id" ON "users" ("sub_tenant_id");

-- Add sub_tenant_id to vehicles table (references sub_tenants)
ALTER TABLE "vehicles" ADD COLUMN IF NOT EXISTS "sub_tenant_id" text REFERENCES "sub_tenants"("id") ON DELETE SET NULL;

-- Add index for faster hierarchy lookups
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_vehicles_sub_tenant_id" ON "vehicles" ("sub_tenant_id");

-- Comment: patients already has sub_tenant_id, tours and billing_claims also have it
