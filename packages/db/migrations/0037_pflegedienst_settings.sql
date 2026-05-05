-- Migration: Mein Pflegedienst Settings (GRAAAAAA-1027)
-- Adds activated Leistungskomplexe IDs to tenant_config

ALTER TABLE "tenant_config"
  ADD COLUMN IF NOT EXISTS "aktivierte_lk_ids" TEXT[] NOT NULL DEFAULT '{}';
