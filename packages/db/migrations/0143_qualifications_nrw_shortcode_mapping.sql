-- Migration 0143: NRW qualification shortcode mapping (Handoff Abschnitt 7.5)
-- GRAAAAAA-14421: Map Handoff Kurzcodes to existing qualifications.name for bundesland='NW'
-- Also adds missing qualification types (PFA LG3, MFA LG3, Auszubildende, FSJ-BJD)
-- Idempotent: UPDATE only when shortcode IS NULL; INSERT with WHERE NOT EXISTS guard

-- 1) Map shortcodes to existing NW qualification names
UPDATE qualifications SET shortcode = 'PPFK'    WHERE bundesland = 'NW'::bundesland_type AND name = 'Examinierte Pflegefachkraft'             AND shortcode IS NULL;
UPDATE qualifications SET shortcode = 'PFK'     WHERE bundesland = 'NW'::bundesland_type AND name = 'Pflegefachassistenz'                     AND shortcode IS NULL;
UPDATE qualifications SET shortcode = 'PH LG1'  WHERE bundesland = 'NW'::bundesland_type AND name = 'Leistungsgruppe 1 (LG1)'                AND shortcode IS NULL;
UPDATE qualifications SET shortcode = 'PH LG2'  WHERE bundesland = 'NW'::bundesland_type AND name = 'Leistungsgruppe 2 (LG2)'                AND shortcode IS NULL;
UPDATE qualifications SET shortcode = 'HWK'     WHERE bundesland = 'NW'::bundesland_type AND name = 'Hauswirtschaftskraft'                    AND shortcode IS NULL;
UPDATE qualifications SET shortcode = 'BK'      WHERE bundesland = 'NW'::bundesland_type AND name = 'Betreuungskraft (§ 43b SGB XI)'          AND shortcode IS NULL;
UPDATE qualifications SET shortcode = 'PK'      WHERE bundesland = 'NW'::bundesland_type AND name = 'Palliative-Care-Fachkraft'               AND shortcode IS NULL;
UPDATE qualifications SET shortcode = 'PA'      WHERE bundesland = 'NW'::bundesland_type AND name = 'Praxisanleiter Pflege'                   AND shortcode IS NULL;

-- 2) Add missing qualification types for NRW (with shortcodes)
DO $$ BEGIN
  INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour, is_system, shortcode)
  SELECT 'NW'::bundesland_type, 'Pflegefachassistenz LG3', 'Pflegefachassistenz Leistungsgruppe 3 (erweiterte Pflege)', 'berufsabschluss', 35, true, 'PFA LG3'
  WHERE NOT EXISTS (SELECT 1 FROM qualifications q WHERE q.bundesland = 'NW'::bundesland_type AND q.name = 'Pflegefachassistenz LG3');
END $$;

DO $$ BEGIN
  INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour, is_system, shortcode)
  SELECT 'NW'::bundesland_type, 'Medizinische Fachangestellte LG3', 'Medizinische Fachangestellte Leistungsgruppe 3 (Behandlungspflege)', 'berufsabschluss', 36, true, 'MFA LG3'
  WHERE NOT EXISTS (SELECT 1 FROM qualifications q WHERE q.bundesland = 'NW'::bundesland_type AND q.name = 'Medizinische Fachangestellte LG3');
END $$;

DO $$ BEGIN
  INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour, is_system, shortcode)
  SELECT 'NW'::bundesland_type, 'Auszubildende Pflege', 'Auszubildende in der Pflegeausbildung (generalistisch)', 'berufsabschluss', 18, true, 'AUS'
  WHERE NOT EXISTS (SELECT 1 FROM qualifications q WHERE q.bundesland = 'NW'::bundesland_type AND q.name = 'Auszubildende Pflege');
END $$;

DO $$ BEGIN
  INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour, is_system, shortcode)
  SELECT 'NW'::bundesland_type, 'FSJ / BFD Pflege', 'Freiwilliges Soziales Jahr oder Bundesfreiwilligendienst im Pflegebereich', 'basiskompetenzen', 15, true, 'FSJ-BJD'
  WHERE NOT EXISTS (SELECT 1 FROM qualifications q WHERE q.bundesland = 'NW'::bundesland_type AND q.name = 'FSJ / BFD Pflege');
END $$;
