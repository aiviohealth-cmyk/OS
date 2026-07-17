-- Migration 0126: Replace partial unique index on doctors(tenant_id, lanr) with non-partial
-- Context: ON CONFLICT (tenant_id, lanr) requires non-partial unique index; partial index
-- WHERE lanr IS NOT NULL causes PostgreSQL to reject the ON CONFLICT clause (GRAAAAAA-9206)
-- PostgreSQL treats NULLs as distinct in unique indexes so multiple NULL-lanr rows per tenant are fine.

DROP INDEX IF EXISTS doctors_tenant_lanr_unique;
CREATE UNIQUE INDEX IF NOT EXISTS IF NOT EXISTS doctors_tenant_lanr_unique ON doctors (tenant_id, lanr);
