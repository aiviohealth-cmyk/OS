-- Create privatleistungen table and add leistungsgrundlagen to tenant_config
-- Migration for GRAAAAAA-1748

-- Create privatleistungen table
CREATE TABLE IF NOT EXISTS privatleistungen (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  unit_type TEXT NOT NULL DEFAULT 'einsatz',
  base_price_cents INTEGER NOT NULL DEFAULT 0,
  time_minutes INTEGER,
  is_aktiviert BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- Create index on tenant_id for tenant isolation queries
CREATE INDEX IF NOT EXISTS idx_privatleistungen_tenant_id ON privatleistungen(tenant_id);

-- Add leistungsgrundlagen column to tenant_config
ALTER TABLE tenant_config
ADD COLUMN leistungsgrundlagen TEXT[] NOT NULL DEFAULT ARRAY['sgb_xi', 'sgb_v']::TEXT[];

-- Add constraint to validate array values (no subqueries allowed in CHECK constraints)
ALTER TABLE tenant_config
ADD CONSTRAINT valid_leistungsgrundlagen_values
CHECK (
  cardinality(leistungsgrundlagen) > 0
  AND leistungsgrundlagen <@ ARRAY['sgb_xi', 'sgb_v', 'privat']::TEXT[]
);