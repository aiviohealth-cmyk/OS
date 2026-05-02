-- Enable RLS on annex_audit_log and tenant_config tables.
-- These tables were created in migrations 0019/0020 without row-level security.
-- annex_audit_log contains patient-specific DSGVO consent actions — DSGVO-critical.

ALTER TABLE "annex_audit_log" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "annex_audit_log_tenant_isolation" ON "annex_audit_log"
  USING (tenant_id = COALESCE(current_setting('app.current_tenant_id', true), ''));

ALTER TABLE "tenant_config" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_config_tenant_isolation" ON "tenant_config"
  USING (tenant_id = COALESCE(current_setting('app.current_tenant_id', true), ''));
