-- Migration 0082: GKV Sync Log (Rollback)
DROP VIEW IF EXISTS gkv_sync_log_latest;
DROP TABLE IF EXISTS gkv_sync_log;
