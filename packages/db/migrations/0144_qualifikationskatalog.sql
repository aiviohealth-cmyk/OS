-- Migration 0144: Zentraler Qualifikationskatalog (bundeslandabhängig)
-- GRAAAAAA-14991 / GRAAAAAA-15166: Replace primaryQualification-Enum + Shortcode-Hardcode with
-- DB-backed shortcode catalog for Pill rendering and EditStaffModal dropdown.
--
-- pill_bg_tint ist text (nicht varchar(7)) — rgba-Werte sind länger als 7 Zeichen.
--
-- Neue Tabelle qualifikationskatalog (separat vom bestehenden 'qualifications'-Katalog
-- für Dokumenten-Nachweise). Shared reference data, kein tenant_id.
--
-- Referenz: Handoff Abschnitt 7.5 — Staff Qualifikations-Pills

DO $$ BEGIN
  CREATE TYPE pill_color_family AS ENUM (
    'red', 'blue', 'teal', 'gray_dark', 'gray', 'yellow', 'purple', 'neutral'
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS qualifikationskatalog (
  id text PRIMARY KEY DEFAULT gen_random_uuid(),
  bundesland bundesland_type NOT NULL,
  code varchar(20) NOT NULL,
  langform varchar(255) NOT NULL,
  pill_color_family pill_color_family,
  pill_text_color varchar(7),
  pill_bg_color varchar(7),
  pill_bg_tint text,
  sort_order text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT qualifikationskatalog_bundesland_code_unique UNIQUE (bundesland, code)
);

COMMENT ON TABLE qualifikationskatalog IS 'Zentraler, bundeslandabhängiger Katalog von Qualifikations-Kurzzeichen (Pill-Codes). Wird für die Darstellung in der Mitarbeiter-Liste und als Dropdown im Bearbeiten-Popup verwendet. Shared reference data — kein tenant_id.';

-- NRW-Katalog nach Handoff Abschnitt 7.5 (idempotent via ON CONFLICT)
INSERT INTO qualifikationskatalog (bundesland, code, langform, pill_color_family, pill_text_color, pill_bg_color, pill_bg_tint, sort_order)
VALUES
  ('NW', 'PPFK',      'Palliativ Pflegefachkraft',           'red',     '#B83A3A', '#7C2727', 'rgba(184,58,58,.13)', '01'),
  ('NW', 'PFK',       'Pflegefachkraft',                      'blue',    '#3D4FAE', '#2A3878', 'rgba(61,79,174,.13)',  '02'),
  ('NW', 'PFA LG3',   'Pflegefachassistenz',                  'teal',    '#2A8C8C', '#1E6363', 'rgba(42,140,140,.13)', '03'),
  ('NW', 'MFA LG3',   'Medizinische*r Fachangestellte*r',     'teal',    '#2A8C8C', '#1E6363', 'rgba(42,140,140,.13)', '04'),
  ('NW', 'PH LG1',    'Pflegehelfer*in (LG1)',                'gray_dark','#4A5468', '#2F3644', 'rgba(74,84,104,.13)',  '05'),
  ('NW', 'PH LG2',    'Pflegehelfer*in (LG2)',                'gray_dark','#4A5468', '#2F3644', 'rgba(74,84,104,.13)',  '06'),
  ('NW', 'PA',        'Pflegeassistenz',                      'gray_dark','#4A5468', '#2F3644', 'rgba(74,84,104,.13)',  '07'),
  ('NW', 'PK',        'Pflegekraft',                          'gray_dark','#4A5468', '#2F3644', 'rgba(74,84,104,.13)',  '08'),
  ('NW', 'HWK',       'Hauswirtschaftskraft',                 'yellow',  '#B87A1A', '#7A4F0E', 'rgba(184,122,26,.13)', '09'),
  ('NW', 'BK',        'Betreuungskraft',                      'purple',  '#A0357A', '#6E2554', 'rgba(160,53,122,.13)', '10'),
  ('NW', 'AUS',       'in Ausbildung',                       'gray',    '#6B7280', '#374151', 'rgba(107,114,128,.13)', '11'),
  -- NOTE: Handoff says 'FSJ/BJD' (with slash), but we use 'FSJ-BJD' (hyphen)
  -- because slashes in codes cause routing/URL issues. The langform field
  -- displays the human-readable form "FSJ / BFD".
  ('NW', 'FSJ-BJD',   'FSJ / BFD',                           'gray',    '#6B7280', '#374151', 'rgba(107,114,128,.13)', '12'),
  ('NW', 'KEINE',     'Keine Angabe',                        'neutral', null,      null,      null,                     '99')
ON CONFLICT (bundesland, code) DO NOTHING;

-- Migrate staff.primary_qualification from enum to text (allow catalog code storage)
ALTER TABLE staff ADD COLUMN IF NOT EXISTS primary_qualification_text text;
UPDATE staff SET primary_qualification_text = primary_qualification::text WHERE primary_qualification_text IS NULL;

-- Remove default from old column (it will be dropped)
ALTER TABLE staff ALTER COLUMN primary_qualification DROP DEFAULT;

-- We keep the old column for backward compatibility during rollout.
-- The Drizzle schema will use the text column going forward.
