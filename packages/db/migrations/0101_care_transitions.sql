-- Migration 0101: DNQP Überleitungsmanagement — care_transitions table
-- Erstellt: 2026-05-26
-- Issue: GRAAAAAA-2860

-- Enum für source_type
DO $$ BEGIN
  CREATE TYPE care_transition_source_type AS ENUM (
    'hospital',
    'other_service',
    'self_care'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Enum für target_type
DO $$ BEGIN
  CREATE TYPE care_transition_target_type AS ENUM (
    'home_care',
    'assisted_living',
    'nursing_home'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Enum für status
DO $$ BEGIN
  CREATE TYPE care_transition_status AS ENUM (
    'planned',
    'in_progress',
    'completed',
    'cancelled'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Tabelle: care_transitions (Überleitungsmanagement)
CREATE TABLE IF NOT EXISTS care_transitions (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  tenant_id text NOT NULL,
  client_id text NOT NULL,

  source_type care_transition_source_type NOT NULL,
  source_name text,
  source_contact_name text,
  source_contact_phone varchar(20),
  source_contact_email varchar(255),

  target_type care_transition_target_type NOT NULL DEFAULT 'home_care',

  transition_date date NOT NULL,
  status care_transition_status NOT NULL DEFAULT 'planned',

  reassessment_48h_required boolean NOT NULL DEFAULT false,
  reassessment_48h_completed boolean NOT NULL DEFAULT false,
  reassessment_48h_deadline timestamptz,

  prescription_id text,

  notes text,
  discharge_summary jsonb,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,

  CONSTRAINT fk_care_transitions_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  CONSTRAINT fk_care_transitions_client FOREIGN KEY (client_id) REFERENCES patients(id) ON DELETE CASCADE
);

-- Indexes
CREATE INDEX IF NOT EXISTS IF NOT EXISTS care_transitions_tenant_idx ON care_transitions (tenant_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS care_transitions_client_idx ON care_transitions (client_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS care_transitions_status_idx ON care_transitions (status);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS care_transitions_date_idx ON care_transitions (transition_date);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS care_transitions_reassessment_idx
  ON care_transitions (reassessment_48h_required, reassessment_48h_completed)
  WHERE reassessment_48h_required = true AND reassessment_48h_completed = false;

-- RLS
ALTER TABLE care_transitions ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY care_transitions_tenant_isolation ON care_transitions
    FOR ALL
    USING (tenant_id = current_setting('app.current_tenant', true)::text);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
