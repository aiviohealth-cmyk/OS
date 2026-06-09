-- Migration NNNN_your_descriptive_name.sql
-- Context: <one-line description of why this migration exists>
-- Related issue: GRAAAAAA-XXXX

-- ════════════════════════════════════════════════════════════════════════════
-- IDEMPOTENT PATTERNS — copy-paste what you need
-- Every construct below is safe to re-run: no "already exists" errors.
-- See CONTRIBUTING.md#database-migrations for the full standard.
-- ════════════════════════════════════════════════════════════════════════════

-- ── CREATE TYPE (no IF NOT EXISTS in PG — use DO $$ wrapper) ──────────────
DO $$ BEGIN
  CREATE TYPE my_enum_type AS ENUM ('value_a', 'value_b', 'value_c');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- ── ALTER TYPE … ADD VALUE ────────────────────────────────────────────────
ALTER TYPE my_enum_type ADD VALUE IF NOT EXISTS 'value_d';

-- ── CREATE TABLE ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS my_table (
  id          text PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   text NOT NULL,
  name        text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- ── ADD COLUMN (always safe) ──────────────────────────────────────────────
ALTER TABLE my_table ADD COLUMN IF NOT EXISTS status text;

-- ── CREATE INDEX ─────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_my_table_tenant ON my_table (tenant_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_my_table_tenant_name ON my_table (tenant_id, name);

-- ── ADD FOREIGN KEY CONSTRAINT ────────────────────────────────────────────
DO $$ BEGIN
  ALTER TABLE my_table
    ADD CONSTRAINT my_table_tenant_id_fkey
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- ── CREATE OR REPLACE FUNCTION ────────────────────────────────────────────
CREATE OR REPLACE FUNCTION my_function() RETURNS void AS $$
BEGIN
  -- function body
END;
$$ LANGUAGE plpgsql;

-- ── CREATE OR REPLACE VIEW ───────────────────────────────────────────────
CREATE OR REPLACE VIEW my_view AS
  SELECT id, tenant_id FROM my_table WHERE status IS NOT NULL;
