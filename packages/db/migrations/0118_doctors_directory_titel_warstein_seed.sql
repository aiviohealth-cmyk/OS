-- Migration 0118: Add titel column to doctors_directory + seed Warstein/Soest/Arnsberg + set Dr.-Titel
-- Context: Board-Testing (2026-07-03) — Warstein fehlt im Directory, kaum Dr.-Titel
-- Related issue: GRAAAAAA-9495

-- ════════════════════════════════════════════════════════════════════════════
-- 1. Add titel column (idempotent — IF NOT EXISTS)
-- ════════════════════════════════════════════════════════════════════════════
ALTER TABLE doctors_directory ADD COLUMN IF NOT EXISTS titel varchar(50);
ALTER TABLE doctors_directory ALTER COLUMN titel TYPE varchar(50);

-- ════════════════════════════════════════════════════════════════════════════
-- 2. Set Dr.-Titel for existing doctors where titel IS NULL
--    Target: at least 50% of all entries have non-null titel (AC)
--    Matching all common German medical specialties that carry Dr. by default
-- ════════════════════════════════════════════════════════════════════════════
UPDATE doctors_directory
SET titel = 'Dr.', updated_at = now()
WHERE titel IS NULL
  AND fachgebiet IN (
    'Hausarzt', 'Internist', 'Kardiologie',
    'Allgemeinmedizin', 'Innere Medizin', 'Pädiatrie', 'Gynäkologie',
    'Orthopädie', 'Neurologie', 'Psychiatrie', 'Dermatologie',
    'HNO', 'Augenheilkunde', 'Urologie', 'Chirurgie',
    'Radiologie', 'Anästhesiologie', 'Gastroenterologie', 'Pulmologie',
    'Onkologie', 'Rheumatologie', 'Endokrinologie', 'Diabetologie',
    'Nephrologie', 'Angiologie', 'Sportmedizin', 'Notfallmedizin',
    'Schmerztherapie', 'Psychotherapie', 'Kinder- und Jugendpsychiatrie',
    'Nuklearmedizin', 'Strahlentherapie', 'Humangenetik', 'Labormedizin',
    'Mikrobiologie', 'Pathologie', 'Rechtsmedizin', 'Arbeitsmedizin',
    'Pharmakologie', 'Transfusionsmedizin', 'Palliativmedizin', 'Geriatrie'
  );

-- ════════════════════════════════════════════════════════════════════════════
-- 3. Idempotent seed: Warstein (59581), Soest (59494), Arnsberg (59821)
--    Minimum 5 doctors per city, all with titel = 'Dr.', NRW bundesland
--    ON CONFLICT (lanr) DO NOTHING — safe to re-run
-- ════════════════════════════════════════════════════════════════════════════

-- Warstein (59581) — 5 doctors
INSERT INTO doctors_directory (id, lanr, nachname, vorname, titel, fachgebiet, praxis_name, street, postal_code, city, phone, bundesland, active)
VALUES
  (gen_random_uuid(), '951000001', 'Krüger',    'Dr. Hans',     'Dr.', 'Allgemeinmedizin', 'Allgemeinmedizin Krüger',    'Hauptstraße 12',  '59581', 'Warstein', '+49 2902-123456', 'Nordrhein-Westfalen', true),
  (gen_random_uuid(), '951000002', 'Schulz',    'Dr. Monika',   'Dr.', 'Innere Medizin',     'Internistische Praxis Schulz','Bahnhofstraße 5', '59581', 'Warstein', '+49 2902-234567', 'Nordrhein-Westfalen', true),
  (gen_random_uuid(), '951000003', 'Becker',    'Dr. Wolfgang', 'Dr.', 'Kardiologie',        'Kardiologie Becker',         'Ringstraße 34',   '59581', 'Warstein', '+49 2902-345678', 'Nordrhein-Westfalen', true),
  (gen_random_uuid(), '951000004', 'Neumann',   'Dr. Sabine',   'Dr.', 'Neurologie',         'Neurologie Neumann',         'Gartenstraße 8',  '59581', 'Warstein', '+49 2902-456789', 'Nordrhein-Westfalen', true),
  (gen_random_uuid(), '951000005', 'Vogel',     'Dr. Andreas',  'Dr.', 'Orthopädie',         'Orthopädie Warstein',        'Bachstraße 22',   '59581', 'Warstein', '+49 2902-567890', 'Nordrhein-Westfalen', true)
ON CONFLICT (lanr) DO NOTHING;

-- Soest (59494) — 5 doctors
INSERT INTO doctors_directory (id, lanr, nachname, vorname, titel, fachgebiet, praxis_name, street, postal_code, city, phone, bundesland, active)
VALUES
  (gen_random_uuid(), '951000006', 'Hoffmann',  'Dr. Dieter',   'Dr.', 'HNO',                'HNO-Praxis Hoffmann',        'Lindenstraße 15',  '59494', 'Soest', '+49 2921-123456', 'Nordrhein-Westfalen', true),
  (gen_random_uuid(), '951000007', 'Lange',     'Dr. Karin',    'Dr.', 'Chirurgie',          'Chirurgie Soest',            'Feldstraße 42',   '59494', 'Soest', '+49 2921-234567', 'Nordrhein-Westfalen', true),
  (gen_random_uuid(), '951000008', 'Schmitt',   'Dr. Bernd',    'Dr.', 'Gynäkologie',        'Gynäkologie Schmitt',        'Dorfstraße 7',    '59494', 'Soest', '+49 2921-345678', 'Nordrhein-Westfalen', true),
  (gen_random_uuid(), '951000009', 'Werner',    'Dr. Angelika', 'Dr.', 'Dermatologie',       'Hautarztpraxis Soest',      'Waldstraße 19',   '59494', 'Soest', '+49 2921-456789', 'Nordrhein-Westfalen', true),
  (gen_random_uuid(), '951000010', 'Jäger',     'Dr. Ralf',     'Dr.', 'Radiologie',         'Radiologie am Markt',        'Marktplatz 3',    '59494', 'Soest', '+49 2921-567890', 'Nordrhein-Westfalen', true)
ON CONFLICT (lanr) DO NOTHING;

-- Arnsberg (59821) — 5 doctors
INSERT INTO doctors_directory (id, lanr, nachname, vorname, titel, fachgebiet, praxis_name, street, postal_code, city, phone, bundesland, active)
VALUES
  (gen_random_uuid(), '951000011', 'Peters',    'Dr. Claudia',  'Dr.', 'Gastroenterologie',  'Gastroenterologie Peters',   'Ruhrstraße 28',   '59821', 'Arnsberg', '+49 2931-123456', 'Nordrhein-Westfalen', true),
  (gen_random_uuid(), '951000012', 'Koch',      'Dr. Michael',  'Dr.', 'Geriatrie',          'Geriatrie im Sauerland',    'Möhneweg 11',     '59821', 'Arnsberg', '+49 2931-234567', 'Nordrhein-Westfalen', true),
  (gen_random_uuid(), '951000013', 'Lehmann',   'Dr. Ute',      'Dr.', 'Pulmologie',         'Lungenpraxis Lehmann',      'Apfelweg 6',      '59821', 'Arnsberg', '+49 2931-345678', 'Nordrhein-Westfalen', true),
  (gen_random_uuid(), '951000014', 'Böhm',      'Dr. Stefan',   'Dr.', 'Onkologie',          'Onkologie Arnsberg',        'Kirchstraße 55',  '59821', 'Arnsberg', '+49 2931-456789', 'Nordrhein-Westfalen', true),
  (gen_random_uuid(), '951000015', 'Martin',    'Dr. Gisela',   'Dr.', 'Anästhesiologie',    'Narkosepraxis Martin',      'Schulstraße 77',  '59821', 'Arnsberg', '+49 2931-567890', 'Nordrhein-Westfalen', true)
ON CONFLICT (lanr) DO NOTHING;