-- Migration 0135_agents_enabled
-- Add agents_enabled JSONB column to tenant_config for sidebar KI-Agents status
-- Related issue: GRAAAAAA-14418

ALTER TABLE tenant_config ADD COLUMN IF NOT EXISTS agents_enabled jsonb NOT NULL DEFAULT '{}'::jsonb;
