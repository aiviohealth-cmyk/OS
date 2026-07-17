-- Migration 0134_org_unit_closure
-- CTO Design Decision: simple kind/ref_id schema (GRAAAAAA-11564)

CREATE TABLE IF NOT EXISTS org_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind TEXT NOT NULL,
  ref_id TEXT NOT NULL,
  display_name VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS org_unit_closure (
  ancestor_id UUID NOT NULL REFERENCES org_units(id) ON DELETE CASCADE,
  descendant_id UUID NOT NULL REFERENCES org_units(id) ON DELETE CASCADE,
  depth INTEGER NOT NULL CHECK (depth >= 0),
  PRIMARY KEY (ancestor_id, descendant_id)
);

CREATE INDEX IF NOT EXISTS idx_org_unit_closure_ancestor ON org_unit_closure(ancestor_id);
CREATE INDEX IF NOT EXISTS idx_org_unit_closure_descendant ON org_unit_closure(descendant_id);
CREATE INDEX IF NOT EXISTS idx_org_units_kind ON org_units(kind);
CREATE INDEX IF NOT EXISTS idx_org_units_ref_id ON org_units(ref_id);
