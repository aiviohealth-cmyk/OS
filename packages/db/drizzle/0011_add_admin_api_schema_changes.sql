-- Migration: 0011_add_admin_api_schema_changes
-- Purpose: Add super_admin role, GKV address fields, ICD-10 validity_status, and admin_audit_log table

-- 1. Add super_admin to user_role enum
ALTER TYPE "user_role" ADD VALUE IF NOT EXISTS 'super_admin';

-- 2. Add address fields to gkv_directory
ALTER TABLE "gkv_directory" ADD COLUMN IF NOT EXISTS "street" varchar(255);
ALTER TABLE "gkv_directory" ADD COLUMN IF NOT EXISTS "postal_code" varchar(10);
ALTER TABLE "gkv_directory" ADD COLUMN IF NOT EXISTS "city" varchar(100);

-- 3. Add validity_status to icd10_codes
ALTER TABLE "icd10_codes" ADD COLUMN IF NOT EXISTS "validity_status" varchar(50);

-- 4. Create admin_audit_log table
CREATE TABLE IF NOT EXISTS "admin_audit_log" (
  id text PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type varchar(50) NOT NULL,
  entity_id text NOT NULL,
  changed_by_user_id text REFERENCES users(id) ON DELETE SET NULL,
  changed_by_agent_id text,
  action varchar(20) NOT NULL,
  old_values jsonb,
  new_values jsonb,
  ip_address varchar(45),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Add index for entity lookups
CREATE INDEX IF NOT EXISTS "admin_audit_log_entity_idx" ON "admin_audit_log" (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS "admin_audit_log_changed_by_idx" ON "admin_audit_log" (changed_by_user_id);
CREATE INDEX IF NOT EXISTS "admin_audit_log_created_at_idx" ON "admin_audit_log" (created_at DESC);
