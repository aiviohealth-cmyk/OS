-- Migration 0077: DNQP Demenz Assessments + Relationship Biography
-- Erstellt: 2026-05-25
-- Issue: GRAAAAAA-2741
-- Rollback: 0077_dnqp_dementia_assessments/down.sql

-- 1. Tabelle: dementia_assessments (Demenz-Assessment nach DNQP)
CREATE TABLE IF NOT EXISTS dementia_assessments (
  id text PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL,
  client_id text NOT NULL,
  assessment_date date NOT NULL,
  mini_cog_score integer, -- Mini-Cog Test Ergebnis (0-5)
  mmst_score integer, -- Mini-Mental-Status-Test (0-30)
  assessor_id text NOT NULL, -- staff_id der assessenden Person
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  
  CONSTRAINT fk_dementia_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  CONSTRAINT fk_dementia_client FOREIGN KEY (client_id) REFERENCES patients(id) ON DELETE CASCADE,
  CONSTRAINT fk_dementia_assessor FOREIGN KEY (assessor_id) REFERENCES staff(id) ON DELETE RESTRICT
);

-- Index für Tenant-Isolation + Performance
CREATE INDEX IF NOT EXISTS dementia_assessments_tenant_idx ON dementia_assessments (tenant_id);
CREATE INDEX IF NOT EXISTS dementia_assessments_client_idx ON dementia_assessments (client_id);
CREATE INDEX IF NOT EXISTS dementia_assessments_assessor_idx ON dementia_assessments (assessor_id);
CREATE INDEX IF NOT EXISTS dementia_assessments_date_idx ON dementia_assessments (assessment_date);

-- 2. Tabelle: relationship_biography (Beziehungsgestaltung + Biografiearbeit)
CREATE TABLE IF NOT EXISTS relationship_biography (
  id text PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL,
  client_id text NOT NULL,
  biografie_text text, -- Biografische Informationen, Präferenzen, Lebensgeschichte
  bezugsperson_id text, -- staff_id der festen Bezugsperson
  erstellt_am date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  
  CONSTRAINT fk_relationship_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  CONSTRAINT fk_relationship_client FOREIGN KEY (client_id) REFERENCES patients(id) ON DELETE CASCADE,
  CONSTRAINT fk_relationship_bezugsperson FOREIGN KEY (bezugsperson_id) REFERENCES staff(id) ON DELETE SET NULL
);

-- Index für Tenant-Isolation + Performance
CREATE INDEX IF NOT EXISTS relationship_biography_tenant_idx ON relationship_biography (tenant_id);
CREATE INDEX IF NOT EXISTS relationship_biography_client_idx ON relationship_biography (client_id);
CREATE INDEX IF NOT EXISTS relationship_biography_bezugsperson_idx ON relationship_biography (bezugsperson_id);

-- 3. RLS (Row Level Security) Policies
ALTER TABLE dementia_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE relationship_biography ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Tenant Isolation
CREATE POLICY dementia_assessments_tenant_isolation ON dementia_assessments
  FOR ALL
  USING (tenant_id = current_setting('app.current_tenant', true)::text);

CREATE POLICY relationship_biography_tenant_isolation ON relationship_biography
  FOR ALL
  USING (tenant_id = current_setting('app.current_tenant', true)::text);
