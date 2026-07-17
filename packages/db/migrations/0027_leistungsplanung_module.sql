-- Migration: 0027_leistungsplanung_module
-- Leistungsplanung: DB-Erweiterung für Entwurf/Freigabe-Status, Intervallplanung,
-- Verordnungs-QR-Scan und Pflegebudget-Tracking

-- ============================================================
-- 1. care_plans — Freigabe-Status-Felder
-- ============================================================
ALTER TABLE care_plans
  ADD COLUMN IF NOT EXISTS lp_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (lp_status IN ('draft', 'approved')),
  ADD COLUMN IF NOT EXISTS approved_by_user_id TEXT REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS freigabe_note TEXT,
  ADD COLUMN IF NOT EXISTS linked_estimate_id TEXT REFERENCES estimates(id);

-- ============================================================
-- 2. care_plan_items — Intervallplanung
-- ============================================================
ALTER TABLE care_plan_items
  ADD COLUMN IF NOT EXISTS wochentage INTEGER[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS zeitfenster_von TIME,
  ADD COLUMN IF NOT EXISTS zeitfenster_bis TIME,
  ADD COLUMN IF NOT EXISTS frequenz_art TEXT DEFAULT 'weekly'
    CHECK (frequenz_art IN ('daily', 'weekly', 'monthly', 'per_visit')),
  ADD COLUMN IF NOT EXISTS frequenz_wert INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS sgb_type TEXT CHECK (sgb_type IN ('XI', 'V', 'PRIVAT')),
  ADD COLUMN IF NOT EXISTS budget_art TEXT;

-- ============================================================
-- 3. Neue Tabelle: verordnungen
-- ============================================================
CREATE TABLE IF NOT EXISTS verordnungen (
  id              TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  patient_id      TEXT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  qr_raw          TEXT,
  verordnung_art  TEXT NOT NULL CHECK (
    verordnung_art IN ('HKP', 'KG', 'VO', 'REHA', 'SONSTIGES')
  ),
  ausstellungs_datum DATE NOT NULL,
  gueltig_von     DATE,
  gueltig_bis     DATE,
  arzt_name       TEXT,
  arzt_lanr       TEXT,
  arzt_bsnr       TEXT,
  diagnose_icd    TEXT[] DEFAULT '{}',
  leistungen      JSONB DEFAULT '[]',
  status          TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'expired', 'cancelled')),
  care_plan_id    TEXT REFERENCES care_plans(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at      TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_verordnungen_patient ON verordnungen(patient_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_verordnungen_tenant  ON verordnungen(tenant_id);

-- ============================================================
-- 4. Neue Tabelle: pflegebudget_config
-- ============================================================
CREATE TABLE IF NOT EXISTS pflegebudget_config (
  id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  pflegegrad    INTEGER NOT NULL CHECK (pflegegrad BETWEEN 1 AND 5),
  budget_art    TEXT NOT NULL
    CHECK (budget_art IN ('pflegegeld', 'sachleistung', 'entlastungsbetrag')),
  betrag_cents  INTEGER NOT NULL,
  gueltig_ab    DATE NOT NULL,
  gueltig_bis   DATE,
  UNIQUE (pflegegrad, budget_art, gueltig_ab)
);

-- Seed: SGB XI Werte 2025
INSERT INTO pflegebudget_config (pflegegrad, budget_art, betrag_cents, gueltig_ab)
VALUES
  (1, 'entlastungsbetrag',  12500, '2025-01-01'),
  (2, 'pflegegeld',         33200, '2025-01-01'),
  (2, 'sachleistung',       76100, '2025-01-01'),
  (2, 'entlastungsbetrag',  12500, '2025-01-01'),
  (3, 'pflegegeld',         57200, '2025-01-01'),
  (3, 'sachleistung',      143200, '2025-01-01'),
  (3, 'entlastungsbetrag',  12500, '2025-01-01'),
  (4, 'pflegegeld',         76400, '2025-01-01'),
  (4, 'sachleistung',      177800, '2025-01-01'),
  (4, 'entlastungsbetrag',  12500, '2025-01-01'),
  (5, 'pflegegeld',         94600, '2025-01-01'),
  (5, 'sachleistung',      220000, '2025-01-01'),
  (5, 'entlastungsbetrag',  12500, '2025-01-01')
ON CONFLICT (pflegegrad, budget_art, gueltig_ab) DO NOTHING;

-- ============================================================
-- 5. patients — Behandlungspflege-Budget (SGB V)
-- ============================================================
ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS behandlungspflege_budget_cents INTEGER;
