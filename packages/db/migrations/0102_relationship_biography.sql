-- Migration 0102: relationship_biography table
-- Issue: GRAAAAAA-2860 — [BE] DNQP Demenz: Schema, API & Events — ambulant

CREATE TABLE IF NOT EXISTS relationship_biography (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  tenant_id text NOT NULL,
  client_id text NOT NULL,
  biografie_text text,
  bezugsperson_id text,
  erstellt_am date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_relationship_biography_client_tenant
  ON relationship_biography(client_id, tenant_id)
  WHERE deleted_at IS NULL;
