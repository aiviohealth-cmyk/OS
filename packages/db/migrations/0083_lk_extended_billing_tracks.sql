-- Migration 0083: Extended LK billing tracks, pricingModel, §45b/AKI/SAPV
-- Issue: GRAAAAAA-2436

-- 1. pricingModel for time-based LKs (LK 31-33 NRW)
DO $$ BEGIN
  CREATE TYPE pricing_model AS ENUM ('fixed', 'per_minute');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE leistungskomplexe
  ADD COLUMN IF NOT EXISTS pricing_model pricing_model NOT NULL DEFAULT 'fixed';

-- 2. billing_track discriminator on leistungsnachweise
DO $$ BEGIN
  CREATE TYPE billing_track AS ENUM (
    'sgb_xi_lk',   -- standard LK billing via Pflegekasse
    'sgb_xi_45b',  -- §45b Entlastungsbetrag (€125/month flat, Kostenerstattung)
    'sgb_v_sapv',  -- §37b SGB V — SAPV via KV
    'sgb_v_aki'    -- §37c SGB V — AKI via §132l contracts
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE leistungsnachweise
  ADD COLUMN IF NOT EXISTS billing_track billing_track NOT NULL DEFAULT 'sgb_xi_lk';

-- 3. §45b Entlastungsbetrag tracking (bundesweit €125/month, per patient)
CREATE TABLE IF NOT EXISTS patient_entlastungsbetraege (
  id                   TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id            TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  patient_id           TEXT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  pflegevertrag_id     TEXT NOT NULL REFERENCES pflegevertraege(id) ON DELETE RESTRICT,
  -- Calendar month this budget applies to
  budget_month         DATE NOT NULL,            -- first day of month, e.g. 2026-05-01
  -- §45b: €125/month entitlement for Pflegegrade 1-5
  entitlement_cents    INTEGER NOT NULL DEFAULT 12500,
  used_cents           INTEGER NOT NULL DEFAULT 0,
  -- Provider may only claim from §45b-approved services
  approved_provider    BOOLEAN NOT NULL DEFAULT FALSE,
  notes                TEXT,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_patient_45b_month UNIQUE (tenant_id, patient_id, budget_month)
);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS patient_entl_tenant_idx ON patient_entlastungsbetraege (tenant_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS patient_entl_patient_idx ON patient_entlastungsbetraege (patient_id);

-- 4. AKI provider contracts (§37c SGB V + §132l SGB V)
CREATE TABLE IF NOT EXISTS aki_vertraege (
  id                   TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id            TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  -- Krankenkasse IK-Nummer (not Pflegekasse)
  krankenkasse_ik      TEXT NOT NULL,
  krankenkasse_name    TEXT NOT NULL,
  -- §132l contract reference number
  vertragsnummer       TEXT,
  valid_from           DATE NOT NULL,
  valid_until          DATE,
  -- Base rates in cents negotiated per contract
  stundensatz_cents    INTEGER,         -- hourly rate for standard AKI care
  beatmung_inv_cents   INTEGER,         -- per-hour rate for invasive ventilation
  beatmung_niv_cents   INTEGER,         -- per-hour rate for non-invasive ventilation
  notes                TEXT,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_aki_vertrag UNIQUE (tenant_id, krankenkasse_ik, valid_from)
);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS aki_vertraege_tenant_idx ON aki_vertraege (tenant_id);

-- 5. SAPV provider contracts (§37b SGB V)
CREATE TABLE IF NOT EXISTS sapv_vertraege (
  id                   TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id            TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  -- KV-Region (e.g. 'KV_NORDRHEIN', 'KV_WESTFALEN_LIPPE', 'KV_HESSEN')
  kv_region            TEXT NOT NULL,
  vertragsnummer       TEXT,
  valid_from           DATE NOT NULL,
  valid_until          DATE,
  -- Fixed daily rate negotiated with KV
  tagessatz_cents      INTEGER,
  notes                TEXT,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_sapv_vertrag UNIQUE (tenant_id, kv_region, valid_from)
);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS sapv_vertraege_tenant_idx ON sapv_vertraege (tenant_id);

-- 6. AKI patient care records
CREATE TABLE IF NOT EXISTS aki_leistungen (
  id                    TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id             TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  patient_id            TEXT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  aki_vertrag_id        TEXT REFERENCES aki_vertraege(id) ON DELETE RESTRICT,
  service_date          DATE NOT NULL,
  -- AKI service type
  leistungsart          TEXT NOT NULL CHECK (leistungsart IN (
    'beatmung_invasiv',
    'beatmung_niv',
    'tracheostomapflege',
    'sekretmanagement',
    'monitoring',
    'medikamentenmanagement',
    'notfallintervention',
    'grundpflege_aki'
  )),
  duration_minutes      INTEGER NOT NULL DEFAULT 0,
  billed_cents          INTEGER,
  -- Links to leistungsnachweis when billing_track = 'sgb_v_aki'
  leistungsnachweis_id  TEXT REFERENCES leistungsnachweise(id) ON DELETE SET NULL,
  notes                 TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS aki_leistungen_tenant_idx ON aki_leistungen (tenant_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS aki_leistungen_patient_idx ON aki_leistungen (patient_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS aki_leistungen_date_idx ON aki_leistungen (service_date);

-- 7. SAPV patient care records
CREATE TABLE IF NOT EXISTS sapv_leistungen (
  id                    TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id             TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  patient_id            TEXT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  sapv_vertrag_id       TEXT REFERENCES sapv_vertraege(id) ON DELETE RESTRICT,
  service_date          DATE NOT NULL,
  leistungsart          TEXT NOT NULL CHECK (leistungsart IN (
    'koordination',
    'schmerztherapie',
    'symptomkontrolle',
    'pflegeleistung',
    'krisenintervention',
    'angehoerigenbegleitung',
    'nachtwache'
  )),
  duration_minutes      INTEGER NOT NULL DEFAULT 0,
  billed_cents          INTEGER,
  leistungsnachweis_id  TEXT REFERENCES leistungsnachweise(id) ON DELETE SET NULL,
  notes                 TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS sapv_leistungen_tenant_idx ON sapv_leistungen (tenant_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS sapv_leistungen_patient_idx ON sapv_leistungen (patient_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS sapv_leistungen_date_idx ON sapv_leistungen (service_date);
