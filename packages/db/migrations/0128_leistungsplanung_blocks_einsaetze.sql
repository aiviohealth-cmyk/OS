-- Migration 0128_leistungsplanung_blocks_einsaetze.sql
-- Context: Leistungsplanung Redesign — LP-version-specific blocks + einsaetze tables,
--          extend leistungsplanungen with kv_status + signatur_token fields.
-- Related issue: GRAAAAAA-12251

-- ════════════════════════════════════════════════════════════════════════════
-- 1. wunschzeit_typ enum
-- ════════════════════════════════════════════════════════════════════════════
DO $$ BEGIN
  CREATE TYPE wunschzeit_typ AS ENUM ('flex', 'fix');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- ════════════════════════════════════════════════════════════════════════════
-- 2. leistungsplanung_blocks — LP-version-specific block groupings
--    (distinct from pflegedienst_block_config which are mandant-wide defaults)
-- ════════════════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS leistungsplanung_blocks (
  id                  text PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id           text NOT NULL
    REFERENCES tenants(id) ON DELETE CASCADE,
  leistungsplanung_id text NOT NULL
    REFERENCES leistungsplanungen(id) ON DELETE CASCADE,
  name                text NOT NULL,
  zeitfenster_start   text NOT NULL,
  zeitfenster_end     text NOT NULL,
  reihenfolge         integer NOT NULL DEFAULT 0,
  is_custom           boolean NOT NULL DEFAULT false,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_lp_blocks_lp_id
  ON leistungsplanung_blocks (leistungsplanung_id);

ALTER TABLE leistungsplanung_blocks ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'leistungsplanung_blocks' AND policyname = 'tenant_isolation'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY tenant_isolation ON leistungsplanung_blocks
        USING (tenant_id = current_setting('app.current_tenant_id', true))
    $policy$;
  END IF;
END $$;

-- ════════════════════════════════════════════════════════════════════════════
-- 3. leistungsplanung_einsaetze — LP-version-specific service entries
--    Has wochentag_bitmask (bit 0=Mo … 6=So) and SGB paragraf
-- ════════════════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS leistungsplanung_einsaetze (
  id                  text PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id           text NOT NULL
    REFERENCES tenants(id) ON DELETE CASCADE,
  block_id            text NOT NULL
    REFERENCES leistungsplanung_blocks(id) ON DELETE CASCADE,
  sgb_paragraf        text,
  leistungskomplex_id text
    REFERENCES leistungskomplexe(id) ON DELETE RESTRICT,
  wochentag_bitmask   integer NOT NULL,
  wunschzeit          text,
  wunschzeit_typ      wunschzeit_typ NOT NULL DEFAULT 'flex',
  reihenfolge         integer NOT NULL DEFAULT 0,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_lp_einsaetze_block_id
  ON leistungsplanung_einsaetze (block_id);

ALTER TABLE leistungsplanung_einsaetze ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'leistungsplanung_einsaetze' AND policyname = 'tenant_isolation'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY tenant_isolation ON leistungsplanung_einsaetze
        USING (tenant_id = current_setting('app.current_tenant_id', true))
    $policy$;
  END IF;
END $$;

-- ════════════════════════════════════════════════════════════════════════════
-- 4. Extend leistungsplanungen: kv_status + signatur_token + signatur_expires_at
--    (signature_status / kv_generated_at etc. added in migration 0127)
-- ════════════════════════════════════════════════════════════════════════════
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS kv_status text DEFAULT 'entwurf';
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signatur_token text;
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signatur_expires_at timestamptz;

-- Re-add signature fields idempotently in case 0127 was not applied
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signature_status text DEFAULT 'none';
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS kv_generated_at timestamptz;
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS pflegevertrag_generated_at timestamptz;
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signature_recipient jsonb;
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signature_document_type text DEFAULT 'kv';
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signed_document_id text;
