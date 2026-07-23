-- Migration 0140: Drop gueltig_bis column from tenant_vollkostensaetze
-- GRAAAAAA-13437: Qualifikationen Backend — Normalisierung, Schema, is_system, Katalog-Seed
-- Purpose: Remove end-date column per architecture decision — simple timeline, start date only.
-- Current rate = newest gueltig_ab <= today (handled in application logic).

ALTER TABLE tenant_vollkostensaetze DROP COLUMN IF EXISTS gueltig_bis;