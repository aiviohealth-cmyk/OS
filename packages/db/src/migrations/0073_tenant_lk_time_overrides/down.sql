-- Migration 0073: Rollback
-- Erstellt: 2026-05-17
-- Issue: GRAAAAAA-2332

-- Drop indexes
DROP INDEX IF EXISTS tenant_lk_overrides_lk_idx;
DROP INDEX IF EXISTS tenant_lk_overrides_tenant_idx;

-- Drop table
DROP TABLE IF EXISTS tenant_leistungskomplex_overrides;
