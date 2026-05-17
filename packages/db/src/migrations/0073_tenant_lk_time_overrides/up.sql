-- Migration 0073: Tenant-specific LK time overrides
-- Erstellt: 2026-05-17
-- Issue: GRAAAAAA-2332

-- Create table for tenant-specific LK time overrides
CREATE TABLE IF NOT EXISTS tenant_leistungskomplex_overrides (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  lk_id TEXT NOT NULL REFERENCES leistungskomplexe(id) ON DELETE CASCADE,
  custom_time_minutes INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_tenant_lk UNIQUE (tenant_id, lk_id)
);

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS tenant_lk_overrides_tenant_idx ON tenant_leistungskomplex_overrides (tenant_id);
CREATE INDEX IF NOT EXISTS tenant_lk_overrides_lk_idx ON tenant_leistungskomplex_overrides (lk_id);
