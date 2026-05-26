-- Migration 0078: DNQP Überleitungsmanagement Ambulant
-- Erstellt: 2026-05-25
-- Issue: GRAAAAAA-2741
-- Rollback: 0078_dnqp_care_transitions/down.sql

-- Enum für source_type und target_type
CREATE TYPE IF NOT EXISTS care_transition_source_type AS ENUM (
  'hospital', -- Krankenhaus
  'other_service', -- Andere Einrichtung / Dienst
  'self_care' -- Eigene Versorgung / Haushalt
);

CREATE TYPE IF NOT EXISTS care_transition_target_type AS ENUM (
  'home_care', -- Häusliche Pflege
  'assisted_living', -- Betreutes Wohnen
  'nursing_home' -- Pflegeheim
);

CREATE TYPE IF NOT EXISTS care_transition_status AS ENUM (
  'planned', -- Geplant
  'in_progress', -- Läuft
  'completed', -- Abgeschlossen
  'cancelled' -- Abgebrochen
);

-- Tabelle: care_transitions (Überleitungsmanagement)
CREATE TABLE IF NOT EXISTS care_transitions (
  id text PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL,
  client_id text NOT NULL,
  
  -- Quelle der Überleitung
  source_type care_transition_source_type NOT NULL,
  source_name text, -- Name der Quelle (z.B. Krankenhausname)
  source_contact_name text, -- Name des Kontakts (z.B. Hausarzt, Krankenhauskontakt)
  source_contact_phone varchar(20), -- Telefonnummer des Kontakts
  source_contact_email varchar(255), -- Email des Kontakts
  
  -- Ziel der Überleitung
  target_type care_transition_target_type NOT NULL DEFAULT 'home_care',
  
  -- Datum + Status
  transition_date date NOT NULL, -- Geplantes / tatsächliches Überleitungsdatum
  status care_transition_status NOT NULL DEFAULT 'planned',
  
  -- 48h-Reassessment-Reminder
  reassessment_48h_required boolean NOT NULL DEFAULT false,
  reassessment_48h_completed boolean NOT NULL DEFAULT false,
  reassessment_48h_deadline timestamptz,
  
  -- Verknüpfung mit prescriptions (HKP plan_source SIS-optional)
  prescription_id text,
  
  -- Dokumentation
  notes text,
  discharge_summary jsonb, -- Entlassungsmanagement-Dokumentation als JSON
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  
  CONSTRAINT fk_care_transitions_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  CONSTRAINT fk_care_transitions_client FOREIGN KEY (client_id) REFERENCES patients(id) ON DELETE CASCADE,
  CONSTRAINT fk_care_transitions_prescription FOREIGN KEY (prescription_id) REFERENCES hkp_verordnungen(id) ON DELETE SET NULL
);

-- Index für Tenant-Isolation + Performance
CREATE INDEX IF NOT EXISTS care_transitions_tenant_idx ON care_transitions (tenant_id);
CREATE INDEX IF NOT EXISTS care_transitions_client_idx ON care_transitions (client_id);
CREATE INDEX IF NOT EXISTS care_transitions_status_idx ON care_transitions (status);
CREATE INDEX IF NOT EXISTS care_transitions_date_idx ON care_transitions (transition_date);
CREATE INDEX IF NOT EXISTS care_transitions_reassessment_idx 
  ON care_transitions (reassessment_48h_required, reassessment_48h_completed) 
  WHERE reassessment_48h_required = true AND reassessment_48h_completed = false;

-- RLS (Row Level Security)
ALTER TABLE care_transitions ENABLE ROW LEVEL SECURITY;

CREATE POLICY care_transitions_tenant_isolation ON care_transitions
  FOR ALL
  USING (tenant_id = current_setting('app.current_tenant', true)::text);

-- Kommentar: 48h-Reminder-Job wird in einer separaten Migration / Job-Modul implementiert
