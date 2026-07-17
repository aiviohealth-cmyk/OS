-- Migration: Tour versioning (Entwurf/Freigabe) + auto-assign drafts

-- Tour versions table: stores snapshots of tour states for draft/release workflow
CREATE TABLE IF NOT EXISTS tour_versions (
  id               TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  tenant_id        TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  tour_id          TEXT NOT NULL REFERENCES tours(id) ON DELETE CASCADE,
  version_number   INTEGER NOT NULL,
  comment          TEXT,
  visits_snapshot  JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_released      BOOLEAN NOT NULL DEFAULT FALSE,
  released_at      TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS tour_versions_tour_idx    ON tour_versions (tour_id);
CREATE INDEX IF NOT EXISTS IF NOT EXISTS tour_versions_tenant_idx  ON tour_versions (tenant_id, created_at DESC);

-- Unique: only one version number per tour
CREATE UNIQUE INDEX IF NOT EXISTS IF NOT EXISTS tour_versions_unique_version ON tour_versions (tour_id, version_number);

-- RLS for tour_versions
ALTER TABLE tour_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY tour_versions_tenant_isolation ON tour_versions
  USING (tenant_id = current_setting('app.current_tenant_id', TRUE));

-- Auto-assign drafts table: stores pending AI auto-assignment proposals
CREATE TABLE IF NOT EXISTS tour_auto_assign_drafts (
  id                              TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  tenant_id                       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  date                            DATE NOT NULL,
  assignments                     JSONB NOT NULL DEFAULT '[]'::jsonb,
  unassignable_visit_ids          JSONB NOT NULL DEFAULT '[]'::jsonb,
  expected_deckungsbeitrag_delta  NUMERIC(10, 2),
  expires_at                      TIMESTAMPTZ NOT NULL,
  created_at                      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS tour_auto_assign_drafts_tenant_idx
  ON tour_auto_assign_drafts (tenant_id, created_at DESC);

-- RLS for auto_assign_drafts
ALTER TABLE tour_auto_assign_drafts ENABLE ROW LEVEL SECURITY;

CREATE POLICY tour_auto_assign_drafts_tenant_isolation ON tour_auto_assign_drafts
  USING (tenant_id = current_setting('app.current_tenant_id', TRUE));
