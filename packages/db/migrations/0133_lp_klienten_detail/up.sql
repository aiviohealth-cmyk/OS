-- Migration 0133_lp_klienten_detail.sql
-- Context: Leistungsplanung Klienten-Detail — Backend API + Schema Migration
-- Related issue: GRAAAAAA-12841
-- Adds: tageszeit enum to blocks, name to einsaetze, leistungsplanungEinsatzId to positionen

-- ════════════════════════════════════════════════════════════════════════════
-- 1. tageszeit enum for Tageszeit-Container (Morgen/Mittag/Abend/Nacht)
-- ════════════════════════════════════════════════════════════════════════════
DO $$ BEGIN
  CREATE TYPE tageszeit AS ENUM ('morgen', 'mittag', 'abend', 'nacht');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- ════════════════════════════════════════════════════════════════════════════
-- 2. Add tageszeit column to leistungsplanung_blocks
-- ════════════════════════════════════════════════════════════════════════════
ALTER TABLE leistungsplanung_blocks 
ADD COLUMN IF NOT EXISTS tageszeit tageszeit NOT NULL DEFAULT 'morgen';

-- ════════════════════════════════════════════════════════════════════════════
-- 3. Add name column to leistungsplanung_einsaetze (for editierbarer Card-Name)
-- ════════════════════════════════════════════════════════════════════════════
ALTER TABLE leistungsplanung_einsaetze 
ADD COLUMN IF NOT EXISTS name text;

-- ════════════════════════════════════════════════════════════════════════════
-- 4. Add leistungsplanungEinsatzId FK to leistungsplanung_positionen
-- ════════════════════════════════════════════════════════════════════════════
ALTER TABLE leistungsplanung_positionen 
ADD COLUMN IF NOT EXISTS leistungsplanung_einsatz_id text
  REFERENCES leistungsplanung_einsaetze(id) ON DELETE CASCADE;

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_lp_positionen_einsatz_id
  ON leistungsplanung_positionen (leistungsplanung_einsatz_id);

-- ════════════════════════════════════════════════════════════════════════════
-- 5. Add care_plan_id to leistungsplanungen
-- Migration 0107 adds this column but was never added to the journal.
-- Adding it here ensures the column exists on any DB that runs this migration.
-- ════════════════════════════════════════════════════════════════════════════
ALTER TABLE leistungsplanungen
  ADD COLUMN IF NOT EXISTS care_plan_id text;

CREATE INDEX IF NOT EXISTS leistungsplanungen_care_plan_id_idx
  ON leistungsplanungen (care_plan_id);
