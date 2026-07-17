CREATE TABLE IF NOT EXISTS pflegedienst_punktwerte (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  bundesland VARCHAR(50) NOT NULL,
  sgb_typ sgb_type_lk NOT NULL,
  punktwert_cent_x10000 INTEGER NOT NULL,
  gueltig_ab DATE NOT NULL,
  gueltig_bis DATE NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT pflegedienst_punktwerte_unique UNIQUE (tenant_id, bundesland, sgb_typ, gueltig_ab)
);
CREATE INDEX IF NOT EXISTS idx_pflegedienst_punktwerte_tenant_date ON pflegedienst_punktwerte(tenant_id, gueltig_ab DESC);
