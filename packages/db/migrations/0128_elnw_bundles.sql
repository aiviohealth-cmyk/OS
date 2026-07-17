-- Migration: 0128_elnw_bundles
-- Purpose: Add elnw_bundles table for Container-XML bundle tracking (TA1_6.4.0 §105 SGB XI)

CREATE TABLE IF NOT EXISTS "elnw_bundles" (
  id text PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL REFERENCES "tenants" (id) ON DELETE CASCADE,
  billing_period_id text NOT NULL REFERENCES "billing_periods" (id) ON DELETE RESTRICT,
  leistungserbringer_ik text NOT NULL,
  kostentraeger_ik text NOT NULL,
  file_name text NOT NULL,
  container_xml text NOT NULL,
  edifact_content text NOT NULL,
  elnw_document_count integer NOT NULL DEFAULT 0,
  checksum_sha256 text NOT NULL,
  file_size_bytes integer NOT NULL DEFAULT 0,
  submission_count integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "elnw_bundles_tenant_period_idx" ON "elnw_bundles" ("tenant_id", "billing_period_id");
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "elnw_bundles_kostentraeger_idx" ON "elnw_bundles" ("kostentraeger_ik");