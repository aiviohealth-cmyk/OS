-- Migration 0085: GKV Sync Log
-- Tabelle zur Protokollierung der GKV-Synchronisationen

CREATE TABLE IF NOT EXISTS gkv_sync_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sync_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  source_url TEXT NOT NULL,
  total_count INTEGER NOT NULL DEFAULT 0,
  inserted_count INTEGER NOT NULL DEFAULT 0,
  updated_count INTEGER NOT NULL DEFAULT 0,
  unchanged_count INTEGER NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  duration_ms INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE gkv_sync_log IS 'Protokolliert alle GKV-Synchronisationen für Audit und Monitoring';
COMMENT ON COLUMN gkv_sync_log.sync_timestamp IS 'Zeitpunkt der Synchronisation';
COMMENT ON COLUMN gkv_sync_log.source_url IS 'Quelle der Daten (z.B. GKV-Spitzenverband URL)';
COMMENT ON COLUMN gkv_sync_log.total_count IS 'Gesamte Anzahl der verarbeiteten Einträge';
COMMENT ON COLUMN gkv_sync_log.inserted_count IS 'Anzahl neu erstellter Einträge';
COMMENT ON COLUMN gkv_sync_log.updated_count IS 'Anzahl aktualisierter Einträge';
COMMENT ON COLUMN gkv_sync_log.unchanged_count IS 'Anzahl unveränderter Einträge';
COMMENT ON COLUMN gkv_sync_log.error_count IS 'Anzahl aufgetretener Fehler';
COMMENT ON COLUMN gkv_sync_log.error_message IS 'Fehlermeldung falls aufgetreten';
COMMENT ON COLUMN gkv_sync_log.duration_ms IS 'Dauer der Synchronisation in Millisekunden';

-- Index für schnelle Abfragen nach Zeitpunkt
CREATE INDEX IF NOT EXISTS idx_gkv_sync_log_timestamp ON gkv_sync_log(sync_timestamp DESC);

-- View für die letzten Syncs
CREATE OR REPLACE VIEW gkv_sync_log_latest AS
SELECT * FROM gkv_sync_log
ORDER BY sync_timestamp DESC
LIMIT 10;
