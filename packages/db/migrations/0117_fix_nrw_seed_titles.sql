-- Migration: 0117_fix_nrw_seed_titles
-- Issue: GRAAAAAA-9206
-- Description: Two fixes for NRW / doctors_directory seed quality:
--
--   1. Normalise title prefixes that were stored inside the vorname column.
--      0116_kbv_nrw_seed_data inserted entries with vorname like 'Dr. Andreas'
--      instead of titel='Dr.', vorname='Andreas'. This split must happen so the
--      FE can pre-fill the Titel form field from the Central-Directory response.
--
--   2. Add Warstein doctors with new, non-conflicting LANRs.
--      The Warstein LANRs in 0116 (123456789–123456791) collide with the TypeScript
--      demo seed (Hans Müller München etc.) so those rows are silently skipped by
--      ON CONFLICT DO NOTHING. We insert them under unique 595810xxx LANRs instead.

-- ── 1. Normalise title prefixes in vorname ────────────────────────────────────

-- "Prof. Dr. X" → titel='Prof. Dr.', vorname='X'
UPDATE doctors_directory
SET
  titel   = 'Prof. Dr.',
  vorname = TRIM(SUBSTRING(vorname FROM 11))   -- skip 'Prof. Dr. ' (10 chars)
WHERE vorname LIKE 'Prof. Dr. %'
  AND titel IS NULL;

-- "Prof. X" (but not "Prof. Dr. X") → titel='Prof.', vorname='X'
UPDATE doctors_directory
SET
  titel   = 'Prof.',
  vorname = TRIM(SUBSTRING(vorname FROM 7))    -- skip 'Prof. ' (6 chars)
WHERE vorname LIKE 'Prof. %'
  AND vorname NOT LIKE 'Prof. Dr. %'
  AND titel IS NULL;

-- "Dr. X" → titel='Dr.', vorname='X'
UPDATE doctors_directory
SET
  titel   = 'Dr.',
  vorname = TRIM(SUBSTRING(vorname FROM 5))    -- skip 'Dr. ' (4 chars)
WHERE vorname LIKE 'Dr. %'
  AND titel IS NULL;

-- ── 2. Ensure Warstein doctors are present with proper title columns ──────────
--    Uses new LANRs (595810xxx) that cannot conflict with any existing data.

INSERT INTO doctors_directory
  (lanr, bsnr, titel, vorname, nachname, fachgebiet, street, postal_code, city, phone, bundesland)
VALUES
  ('595810001', '595810001', NULL,     'Michael', 'Müller',  'Allgemeinmedizin', 'Hauptstraße 45',   '59581', 'Warstein', '02902-12345', 'Nordrhein-Westfalen'),
  ('595810002', '595810002', 'Dr.',    'Andreas', 'Schmidt', 'Innere Medizin',   'Soester Straße 12','59581', 'Warstein', '02902-23456', 'Nordrhein-Westfalen'),
  ('595810003', '595810003', 'Dr.',    'Thomas',  'Weber',   'Orthopädie',       'Kirchplatz 8',     '59581', 'Warstein', '02902-34567', 'Nordrhein-Westfalen')
ON CONFLICT (lanr) DO NOTHING;
