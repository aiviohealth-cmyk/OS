-- Patient Budget Engine (SGB XI) — migration 0056
-- Creates: patient_budget_config, patient_budget_ledger tables
-- References: patients(id)

-- Patient Budget Configuration (per-patient budget limits)
CREATE TABLE IF NOT EXISTS patient_budget_config (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id    TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  valid_from    DATE NOT NULL,
  valid_until   DATE,
  pflegegrad    SMALLINT NOT NULL CHECK (pflegegrad BETWEEN 1 AND 5),
  sachleistung_monthly_max   NUMERIC(10,2) NOT NULL DEFAULT 0,
  entlastungsbetrag_monthly  NUMERIC(10,2) NOT NULL DEFAULT 125.00,
  verhinderungspflege_annual NUMERIC(10,2) NOT NULL DEFAULT 0,
  pflegegeld_monthly         NUMERIC(10,2) NOT NULL DEFAULT 0,
  sgb_v_active               BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (patient_id, valid_from)
);

CREATE INDEX IF NOT EXISTS idx_patient_budget_config_patient 
  ON patient_budget_config (patient_id, valid_from);

-- Patient Budget Ledger (tracks actual usage per month)
CREATE TABLE IF NOT EXISTS patient_budget_ledger (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id   TEXT NOT NULL REFERENCES patients(id),
  visit_id     UUID,  -- nullable, FK to visits (may not exist yet)
  budget_year  SMALLINT NOT NULL,
  budget_month SMALLINT NOT NULL CHECK (budget_month BETWEEN 1 AND 12),
  budget_type  TEXT NOT NULL CHECK (budget_type IN (
                 'sgb_xi_36', 'sgb_xi_45b', 'sgb_xi_39',
                 'sgb_xi_37_pflegegeld', 'sgb_v', 'private')),
  amount       NUMERIC(10,2) NOT NULL,
  description  TEXT,
  recorded_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_budget_ledger_patient_month
  ON patient_budget_ledger (patient_id, budget_year, budget_month);

-- RLS Policies (multi-tenancy via patients table join)
ALTER TABLE patient_budget_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_budget_ledger ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_config" ON patient_budget_config
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM patients
      WHERE patients.id = patient_budget_config.patient_id
        AND patients.tenant_id = current_setting('app.current_tenant_id', true)
    )
  );

CREATE POLICY "tenant_isolation_ledger" ON patient_budget_ledger
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM patients
      WHERE patients.id = patient_budget_ledger.patient_id
        AND patients.tenant_id = current_setting('app.current_tenant_id', true)
    )
  );
