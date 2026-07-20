-- Migration 0086: GKV Sync Changes — field-level change log
-- Tracks individual field changes during GKV sync for stale-data detection

CREATE TABLE IF NOT EXISTS gkv_sync_changes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gkv_ik_nummer VARCHAR(9) NOT NULL,
  gkv_name VARCHAR(255) NOT NULL,
  field_name VARCHAR(100) NOT NULL,
  old_value TEXT,
  new_value TEXT,
  sync_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  accepted_at TIMESTAMPTZ,
  accepted_by_user_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE gkv_sync_changes IS 'Field-level change log of GKV directory data per sync';
COMMENT ON COLUMN gkv_sync_changes.gkv_ik_nummer IS 'IK number of the changed GKV entry';
COMMENT ON COLUMN gkv_sync_changes.field_name IS 'Name of the changed field (name, short_name, type, street, postal_code, city)';
COMMENT ON COLUMN gkv_sync_changes.old_value IS 'Previous value before the change';
COMMENT ON COLUMN gkv_sync_changes.new_value IS 'New value after the change';
COMMENT ON COLUMN gkv_sync_changes.sync_timestamp IS 'When this change was detected during sync';
COMMENT ON COLUMN gkv_sync_changes.accepted_at IS 'When a user accepted this change for their Kostentraeger';
COMMENT ON COLUMN gkv_sync_changes.accepted_by_user_id IS 'User who accepted this change';

CREATE INDEX IF NOT EXISTS idx_gkv_sync_changes_sync_ts ON gkv_sync_changes(sync_timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_gkv_sync_changes_ik ON gkv_sync_changes(gkv_ik_nummer);
CREATE INDEX IF NOT EXISTS idx_gkv_sync_changes_accepted ON gkv_sync_changes(accepted_at) WHERE accepted_at IS NULL;