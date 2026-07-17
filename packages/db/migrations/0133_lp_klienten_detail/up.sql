-- Migration 0133_lp_klienten_detail.sql
-- Context: Leistungsplanung Klienten-Detail — Backend API + Schema Migration
-- Related issue: GRAAAAAA-12841
-- Adds: tageszeit enum to blocks, name to einsaetze, leistungsplanungEinsatzId to positionen,
--       care_plan_id to leistungsplanungen.
-- Also guards for 0107/0128 journal-gaps: creates LP tables if absent so drizzle-kit
-- can apply this migration on a fresh DB without REPAIR_SQL having run first.

-- ════════════════════════════════════════════════════════════════════════════
-- 0. Enums (idempotent)
-- ════════════════════════════════════════════════════════════════════════════
DO $$ BEGIN
  CREATE TYPE tageszeit AS ENUM ('morgen', 'mittag', 'abend', 'nacht');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE wunschzeit_typ AS ENUM ('flex', 'fix');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- lp_kostentraeger avoids collision with the kostentraeger TABLE (row type = same namespace).
-- If a prior env ran the unjournaled 0107 migration and has a 'kostentraeger' enum, rename it.
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_type
    WHERE typname = 'kostentraeger' AND typtype = 'e'
      AND typnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
  ) THEN
    ALTER TYPE kostentraeger RENAME TO lp_kostentraeger;
  ELSIF NOT EXISTS (
    SELECT 1 FROM pg_type
    WHERE typname = 'lp_kostentraeger' AND typtype = 'e'
      AND typnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
  ) THEN
    CREATE TYPE lp_kostentraeger AS ENUM('sgb_xi', 'sgb_v', 'sgb_xii', 'selbstzahler');
  END IF;
END $$;

-- ════════════════════════════════════════════════════════════════════════════
-- 1. Ensure leistungsplanung_blocks exists (journal-gap guard for 0128)
--    0128_leistungsplanung_blocks_einsaetze.sql was written but never journaled;
--    CREATE TABLE IF NOT EXISTS is a no-op when REPAIR_SQL already ran.
-- ════════════════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS leistungsplanung_blocks (
  id                  text PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id           text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  leistungsplanung_id text NOT NULL REFERENCES leistungsplanungen(id) ON DELETE CASCADE,
  name                text NOT NULL,
  zeitfenster_start   text NOT NULL,
  zeitfenster_end     text NOT NULL,
  reihenfolge         integer NOT NULL DEFAULT 0,
  is_custom           boolean NOT NULL DEFAULT false,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_lp_blocks_lp_id ON leistungsplanung_blocks (leistungsplanung_id);

ALTER TABLE leistungsplanung_blocks ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY tenant_isolation ON leistungsplanung_blocks
    USING (tenant_id = current_setting('app.current_tenant_id', true));
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- ════════════════════════════════════════════════════════════════════════════
-- 2. Ensure leistungsplanung_einsaetze exists (journal-gap guard for 0128)
-- ════════════════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS leistungsplanung_einsaetze (
  id                  text PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id           text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  block_id            text NOT NULL REFERENCES leistungsplanung_blocks(id) ON DELETE CASCADE,
  sgb_paragraf        text,
  leistungskomplex_id text REFERENCES leistungskomplexe(id) ON DELETE RESTRICT,
  wochentag_bitmask   integer NOT NULL,
  wunschzeit          text,
  wunschzeit_typ      wunschzeit_typ NOT NULL DEFAULT 'flex',
  reihenfolge         integer NOT NULL DEFAULT 0,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_lp_einsaetze_block_id ON leistungsplanung_einsaetze (block_id);

ALTER TABLE leistungsplanung_einsaetze ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY tenant_isolation ON leistungsplanung_einsaetze
    USING (tenant_id = current_setting('app.current_tenant_id', true));
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- ════════════════════════════════════════════════════════════════════════════
-- 3. Add tageszeit column to leistungsplanung_blocks
-- ════════════════════════════════════════════════════════════════════════════
ALTER TABLE leistungsplanung_blocks
ADD COLUMN IF NOT EXISTS tageszeit tageszeit NOT NULL DEFAULT 'morgen';

-- ════════════════════════════════════════════════════════════════════════════
-- 4. Add name column to leistungsplanung_einsaetze (for editierbarer Card-Name)
-- ════════════════════════════════════════════════════════════════════════════
ALTER TABLE leistungsplanung_einsaetze
ADD COLUMN IF NOT EXISTS name text;

-- ════════════════════════════════════════════════════════════════════════════
-- 5. Add leistungsplanung_einsatz_id FK to leistungsplanung_positionen
-- ════════════════════════════════════════════════════════════════════════════
ALTER TABLE leistungsplanung_positionen
ADD COLUMN IF NOT EXISTS leistungsplanung_einsatz_id text
  REFERENCES leistungsplanung_einsaetze(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_lp_positionen_einsatz_id
  ON leistungsplanung_positionen (leistungsplanung_einsatz_id);

-- ════════════════════════════════════════════════════════════════════════════
-- 6. Add kostentraeger to leistungsplanung_positionen (journal-gap guard for 0107)
--    0107_leistungsplanung_care_plan_id_kostentraeger.sql was never journaled.
-- ════════════════════════════════════════════════════════════════════════════
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'leistungsplanung_positionen' AND column_name = 'kostentraeger'
  ) THEN
    ALTER TABLE leistungsplanung_positionen
    ADD COLUMN kostentraeger lp_kostentraeger NOT NULL DEFAULT 'sgb_xi';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS IF NOT EXISTS leistungsplanung_positionen_kostentraeger_idx
  ON leistungsplanung_positionen (kostentraeger);

-- ════════════════════════════════════════════════════════════════════════════
-- 7. Add care_plan_id to leistungsplanungen (journal-gap guard for 0107)
--    0107_leistungsplanung_care_plan_id_kostentraeger.sql was never journaled.
-- ════════════════════════════════════════════════════════════════════════════
ALTER TABLE leistungsplanungen
  ADD COLUMN IF NOT EXISTS care_plan_id text;

CREATE INDEX IF NOT EXISTS IF NOT EXISTS leistungsplanungen_care_plan_id_idx
  ON leistungsplanungen (care_plan_id);

-- ════════════════════════════════════════════════════════════════════════════
-- 8. Backfill leistungsplanungen columns from unjournaled 0127/0128 migrations
--    These columns are in the drizzle schema and required for all queries.
--    If the REPAIR_SQL from GRAAAAAA-12775 already ran, IF NOT EXISTS is a no-op.
-- ════════════════════════════════════════════════════════════════════════════
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signature_status text DEFAULT 'none';
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS kv_generated_at timestamptz;
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS pflegevertrag_generated_at timestamptz;
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signature_recipient jsonb;
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signature_document_type text DEFAULT 'kv';
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signed_document_id text;
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS kv_status text DEFAULT 'entwurf';
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signatur_token text;
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signatur_expires_at timestamptz;
