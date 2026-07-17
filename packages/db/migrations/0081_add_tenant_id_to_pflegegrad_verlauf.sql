-- Add tenant_id to pflegegrad_verlauf table
ALTER TABLE pflegegrad_verlauf ADD COLUMN IF NOT EXISTS tenant_id text NOT NULL DEFAULT '' REFERENCES tenants(id);

-- Create index for tenant filtering
CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_pflegegrad_verlauf_tenant ON pflegegrad_verlauf(tenant_id);
