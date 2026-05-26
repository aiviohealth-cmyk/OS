-- Migration 0081: Equipment Checklist for DNQP transitions
-- Erstellt: 2026-05-26
-- Issue: GRAAAAAA-3046
-- Rollback: 0081_equipment_checklists/down.sql

-- Create equipment_type enum
CREATE TYPE IF NOT EXISTS equipment_type AS ENUM (
  'wheelchair',
  'walker',
  'bed',
  'commode',
  'shower_chair',
  'hospital_bed',
  'oxygen_equipment',
  'suction_equipment',
  'other'
);

-- Create equipment_status enum
CREATE TYPE IF NOT EXISTS equipment_status AS ENUM ('present', 'applied', 'missing');

-- Create equipment_checklist table
CREATE TABLE IF NOT EXISTS equipment_checklist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL,
  client_id text NOT NULL,
  equipment_type equipment_type NOT NULL,
  status equipment_status NOT NULL DEFAULT 'missing',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT equipment_checklist_unique_client_equipment UNIQUE (client_id, equipment_type),
  CONSTRAINT fk_equipment_checklist_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  CONSTRAINT fk_equipment_checklist_client FOREIGN KEY (client_id) REFERENCES patients(id) ON DELETE CASCADE
);

-- Index für Tenant-Isolation + Performance
CREATE INDEX IF NOT EXISTS equipment_checklist_tenant_idx ON equipment_checklist (tenant_id);
CREATE INDEX IF NOT EXISTS equipment_checklist_client_idx ON equipment_checklist (client_id);

-- RLS (Row Level Security)
ALTER TABLE equipment_checklist ENABLE ROW LEVEL SECURITY;

CREATE POLICY equipment_checklist_tenant_isolation ON equipment_checklist
  FOR ALL
  USING (tenant_id = current_setting('app.current_tenant', true)::text);
