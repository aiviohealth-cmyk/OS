DO $$ BEGIN
  CREATE TYPE interruption_type AS ENUM (
    'KRANKENHAUS',
    'REHABILITATION',
    'KURZZEITPFLEGE',
    'URLAUB_KLIENT',
    'SONSTIGES'
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS care_interruptions (
  id text PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id text NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  care_period_id text REFERENCES patient_care_periods(id) ON DELETE SET NULL,
  tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  type interruption_type NOT NULL,
  start_date date NOT NULL,
  end_date date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS care_interruptions_patient_id_idx ON care_interruptions(patient_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS care_interruptions_tenant_id_idx ON care_interruptions(tenant_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS care_interruptions_type_idx ON care_interruptions(type);
