-- Migration: Einsätze + Einsatz-Leistungen für Leistungsplanung-Workbench
-- GRAAAAAA-1732

DO $$ BEGIN
  CREATE TYPE start_typ AS ENUM ('wunsch', 'pflicht');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE einsatz_intervall AS ENUM ('daily', 'custom');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS einsaetze (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  leistungsplanung_id TEXT NOT NULL REFERENCES leistungsplanungen(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  zeitfenster_start TEXT NOT NULL,
  zeitfenster_end TEXT NOT NULL,
  fixe_startzeit BOOLEAN NOT NULL DEFAULT false,
  start_typ start_typ NOT NULL DEFAULT 'wunsch',
  sort_order INTEGER NOT NULL DEFAULT 0,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS einsatz_leistungen (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  einsatz_id TEXT NOT NULL REFERENCES einsaetze(id) ON DELETE CASCADE,
  leistungskomplex_id TEXT NOT NULL REFERENCES leistungskomplexe(id) ON DELETE RESTRICT,
  wochentage TEXT NOT NULL DEFAULT '[]',
  intervall einsatz_intervall NOT NULL DEFAULT 'daily'
);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS einsaetze_tenant_planung_idx ON einsaetze(tenant_id, leistungsplanung_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS einsaetze_sort_order_idx ON einsaetze(leistungsplanung_id, sort_order);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS einsatz_leistungen_einsatz_idx ON einsatz_leistungen(einsatz_id);
