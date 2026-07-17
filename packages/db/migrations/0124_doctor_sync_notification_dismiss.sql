-- Migration 0124_doctor_sync_notification_dismiss.sql
-- Context: Add doctor_sync_notification_dismissed_at to tenants table for Phase 4 monthly notification tracking
-- Related issue: GRAAAAAA-11897

ALTER TABLE tenants ADD COLUMN IF NOT EXISTS doctor_sync_notification_dismissed_at timestamptz;

CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_tenants_doctor_sync_dismissed ON tenants (doctor_sync_notification_dismissed_at);