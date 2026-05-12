-- Migration 0052: Patient Betreuung/Vollmacht + DSGVO-Einwilligung + Schlüsselnummer + Sprachpräferenz
-- Issue: GRAAAAAA-1814

-- Betreuer/Vorsorgevollmacht (BGB §1896)
ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS betreuer_name TEXT,
  ADD COLUMN IF NOT EXISTS betreuer_telefon TEXT,
  ADD COLUMN IF NOT EXISTS betreuer_art TEXT, -- gesetzlich | vorsorgevollmacht | betreuungsverfuegung
  ADD COLUMN IF NOT EXISTS betreuer_umfang TEXT,
  ADD COLUMN IF NOT EXISTS betreuer_registernummer TEXT,
  ADD COLUMN IF NOT EXISTS patientenverfuegung_vorhanden BOOLEAN NOT NULL DEFAULT false;

-- DSGVO-Einwilligung (DSGVO Art. 9)
ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS dsgvo_einwilligung_datum TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS dsgvo_widerruf_datum TIMESTAMPTZ;

-- UX-Qualität (P2)
ALTER TABLE patients
  ADD COLUMN IF NOT EXISTS schluessel_nummer TEXT,      -- Schlüsselnummer/Keysafe-Code
  ADD COLUMN IF NOT EXISTS sprach_praeferenz TEXT,      -- z.B. "de", "tr", "ru", "ar"
  ADD COLUMN IF NOT EXISTS besuchs_hinweise TEXT;       -- Freitext: Parken, Haustier, Klingel etc.
