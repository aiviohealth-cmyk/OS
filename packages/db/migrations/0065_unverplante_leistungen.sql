-- Migration 0065: unverplante_leistungen table
-- Pool of services not yet assigned to an Einsatz (staging area for the new
-- Leistungsauswahl-First approach).

ALTER TABLE hkp_verordnungen
  ADD COLUMN IF NOT EXISTS arzt_bsnr          VARCHAR(9),
  ADD COLUMN IF NOT EXISTS arzt_lanr          VARCHAR(9),
  ADD COLUMN IF NOT EXISTS ausstellungs_datum  DATE,
  ADD COLUMN IF NOT EXISTS gueltig_von         DATE,
  ADD COLUMN IF NOT EXISTS gueltig_bis         DATE,
  ADD COLUMN IF NOT EXISTS hauptdiagnose_icd   VARCHAR(20),
  ADD COLUMN IF NOT EXISTS nebendiagnosen      TEXT[],
  ADD COLUMN IF NOT EXISTS versichertennummer  VARCHAR(30),
  ADD COLUMN IF NOT EXISTS patient_geschlecht  VARCHAR(1),
  ADD COLUMN IF NOT EXISTS leistungen          JSONB,
  ADD COLUMN IF NOT EXISTS besondere_hinweise  TEXT,
  ADD COLUMN IF NOT EXISTS qualifikation_anforderung TEXT,
  ADD COLUMN IF NOT EXISTS zeitliche_vorgaben  TEXT,
  ADD COLUMN IF NOT EXISTS qr_format           VARCHAR(20),
  ADD COLUMN IF NOT EXISTS qr_raw_hash         VARCHAR(64),
  ADD COLUMN IF NOT EXISTS patient_data_verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS verification_mismatches  JSONB;

CREATE TABLE IF NOT EXISTS unverplante_leistungen (
  id                    TEXT        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id             TEXT        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  leistungsplanung_id   TEXT        NOT NULL REFERENCES leistungsplanungen(id) ON DELETE CASCADE,
  leistungskomplex_id   TEXT        REFERENCES leistungskomplexe(id) ON DELETE RESTRICT,
  privatleistung_id     TEXT        REFERENCES privatleistungen(id) ON DELETE RESTRICT,
  -- source: 'catalog' | 'hkp_verordnung' | 'manual' | 'privat'
  source_type           TEXT        NOT NULL DEFAULT 'catalog',
  source_id             TEXT,
  description           TEXT        NOT NULL,
  unit_type             TEXT        NOT NULL DEFAULT 'einsatz',
  base_price_cents      INTEGER     NOT NULL DEFAULT 0,
  time_minutes          INTEGER,
  -- 'XI' | 'V' | 'privat'
  sgb_type              TEXT,
  -- 'sachleistung' | 'entlastungsbetrag' | 'behandlungspflege' | 'privat'
  budget_art            TEXT,
  sort_order            INTEGER     NOT NULL DEFAULT 0,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_unverplante_leistungen_planung
  ON unverplante_leistungen(leistungsplanung_id);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_unverplante_leistungen_tenant
  ON unverplante_leistungen(tenant_id);

-- RLS (row-level security) — mirrors pattern used by other tables
ALTER TABLE unverplante_leistungen ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'unverplante_leistungen'
      AND policyname = 'tenant_isolation'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY tenant_isolation ON unverplante_leistungen
        USING (tenant_id = current_setting('app.current_tenant_id', true))
    $policy$;
  END IF;
END $$;
