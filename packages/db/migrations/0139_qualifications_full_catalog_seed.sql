-- Migration 0139: Full qualification catalog seed — all 16 Bundesländer, §132a Abs. 4 SGB V
-- GRAAAAAA-13437: Normalisierung, Schema, is_system, Katalog-Seed
-- Complements 0131 + 0134 with missing qualification types:
--   Betreuungskraft (§ 43b SGB XI), Wundmanager, Palliative-Care-Fachkraft, Hygienebeauftragter,
--   Pflegehelfer (Pflegehelferin), plus Bundesland-specific variants
-- Idempotent: INSERT … WHERE NOT EXISTS guard prevents duplicates

DO $$ DECLARE bl text; v_rate integer; v_name text; v_desc text; v_cat text; BEGIN
  FOREACH bl IN ARRAY ARRAY['BW','BY','BE','BB','HB','HH','HE','MV','NI','NW','RP','SL','SN','ST','SH','TH'] LOOP

    -- Betreuungskraft §43b SGB XI (gilt bundesweit, regional leicht angepasste Sätze)
    v_name := 'Betreuungskraft (§ 43b SGB XI)';
    v_desc := 'Betreuungskraft nach §43b SGB XI für Alltagsbegleiter-Dienste';
    v_cat  := 'berufsabschluss';
    v_rate := CASE bl WHEN 'HH' THEN 35 WHEN 'BE' THEN 34 WHEN 'NW' THEN 34 WHEN 'BW' THEN 33 WHEN 'HE' THEN 33 WHEN 'BY' THEN 33 WHEN 'HB' THEN 32 WHEN 'SH' THEN 32 WHEN 'NI' THEN 32 WHEN 'RP' THEN 31 WHEN 'SL' THEN 31 ELSE 29 END;
    INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour, is_system)
    SELECT bl::bundesland_type, v_name, v_desc, ('berufsabschluss')::qualification_category_type, v_rate, true
    WHERE NOT EXISTS (SELECT 1 FROM qualifications q2 WHERE q2.bundesland = bl::bundesland_type AND q2.name = v_name);

    -- Wundmanager ICW
    v_name := 'Wundmanager (ICW)';
    v_desc := 'Zertifizierte/r Wundmanager/in nach ICW-Standard (Initiative Chronische Wunden)';
    v_cat  := 'zusatzqualifikation';
    v_rate := CASE bl WHEN 'HH' THEN 57 WHEN 'BE' THEN 56 WHEN 'NW' THEN 56 WHEN 'BW' THEN 55 WHEN 'HE' THEN 55 WHEN 'BY' THEN 55 WHEN 'HB' THEN 55 WHEN 'SH' THEN 54 WHEN 'NI' THEN 55 WHEN 'RP' THEN 54 WHEN 'SL' THEN 54 ELSE 53 END;
    INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour, is_system)
    SELECT bl::bundesland_type, v_name, v_desc, ('zusatzqualifikation')::qualification_category_type, v_rate, true
    WHERE NOT EXISTS (SELECT 1 FROM qualifications q2 WHERE q2.bundesland = bl::bundesland_type AND q2.name = v_name);

    -- Palliativfachkraft / Palliative Care
    v_name := 'Palliative-Care-Fachkraft';
    v_desc := 'Zusatzqualifikation Palliativpflege und Palliative Care nach §132a SGB V';
    v_cat  := 'zusatzqualifikation';
    v_rate := CASE bl WHEN 'HH' THEN 60 WHEN 'BE' THEN 59 WHEN 'NW' THEN 59 WHEN 'BW' THEN 58 WHEN 'HE' THEN 58 WHEN 'BY' THEN 58 WHEN 'HB' THEN 58 WHEN 'SH' THEN 57 WHEN 'NI' THEN 58 WHEN 'RP' THEN 57 WHEN 'SL' THEN 57 ELSE 56 END;
    INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour, is_system)
    SELECT bl::bundesland_type, v_name, v_desc, ('zusatzqualifikation')::qualification_category_type, v_rate, true
    WHERE NOT EXISTS (SELECT 1 FROM qualifications q2 WHERE q2.bundesland = bl::bundesland_type AND q2.name = v_name);

    -- Hygienebeauftragte/r in der Pflege
    v_name := 'Hygienebeauftragte Pflege';
    v_desc := 'Hygienebeauftragte/r für ambulante und stationäre Pflegeeinrichtungen gemäß § 23 IfSG';
    v_cat  := 'fortbildung';
    v_rate := CASE bl WHEN 'HH' THEN 54 WHEN 'BE' THEN 53 WHEN 'NW' THEN 54 WHEN 'BW' THEN 54 WHEN 'HE' THEN 53 WHEN 'BY' THEN 53 WHEN 'HB' THEN 53 WHEN 'SH' THEN 52 WHEN 'NI' THEN 53 WHEN 'RP' THEN 52 WHEN 'SL' THEN 52 ELSE 51 END;
    INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour, is_system)
    SELECT bl::bundesland_type, v_name, v_desc, ('fortbildung')::qualification_category_type, v_rate, true
    WHERE NOT EXISTS (SELECT 1 FROM qualifications q2 WHERE q2.bundesland = bl::bundesland_type AND q2.name = v_name);

    -- Pflegehelfer/in (ungelernte/angelernte Pflegehilfe — unterhalb Pflegehilfskraft)
    v_name := 'Pflegehelfer (angelernt)';
    v_desc := 'Angelernte Pflegehilfe ohne formale Pflegeausbildung, unterstützt Pflegefachkräfte bei einfachen Hilfeleistungen';
    v_cat  := 'basiskompetenzen';
    v_rate := CASE bl WHEN 'HH' THEN 22 WHEN 'BE' THEN 21 WHEN 'NW' THEN 21 WHEN 'BW' THEN 20 WHEN 'HE' THEN 20 WHEN 'BY' THEN 20 WHEN 'HB' THEN 20 WHEN 'SH' THEN 20 WHEN 'NI' THEN 19 WHEN 'RP' THEN 19 WHEN 'SL' THEN 19 ELSE 17 END;
    INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour, is_system)
    SELECT bl::bundesland_type, v_name, v_desc, ('basiskompetenzen')::qualification_category_type, v_rate, true
    WHERE NOT EXISTS (SELECT 1 FROM qualifications q2 WHERE q2.bundesland = bl::bundesland_type AND q2.name = v_name);

    -- Altenpfleger/in (Bestandsschutz nach PflBG-Übergang)
    v_name := 'Altenpfleger';
    v_desc := 'Staatlich anerkannte/r Altenpfleger/in (Bestandsschutz nach PflBG)';
    v_cat  := 'berufsabschluss';
    v_rate := CASE bl WHEN 'HH' THEN 46 WHEN 'BE' THEN 45 WHEN 'NW' THEN 45 WHEN 'BW' THEN 44 WHEN 'HE' THEN 44 WHEN 'BY' THEN 44 WHEN 'HB' THEN 44 WHEN 'SH' THEN 43 WHEN 'NI' THEN 44 WHEN 'RP' THEN 43 WHEN 'SL' THEN 43 ELSE 42 END;
    INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour, is_system)
    SELECT bl::bundesland_type, v_name, v_desc, ('berufsabschluss')::qualification_category_type, v_rate, true
    WHERE NOT EXISTS (SELECT 1 FROM qualifications q2 WHERE q2.bundesland = bl::bundesland_type AND q2.name = v_name);

    -- Gesundheits- und Krankenpfleger/in (Bestandsschutz)
    v_name := 'Gesundheits- und Krankenpfleger';
    v_desc := 'Gesundheits- und Krankenpfleger/in (Bestandsschutz nach KrPflG)';
    v_cat  := 'berufsabschluss';
    v_rate := CASE bl WHEN 'HH' THEN 46 WHEN 'BE' THEN 45 WHEN 'NW' THEN 45 WHEN 'BW' THEN 44 WHEN 'HE' THEN 44 WHEN 'BY' THEN 44 WHEN 'HB' THEN 44 WHEN 'SH' THEN 43 WHEN 'NI' THEN 44 WHEN 'RP' THEN 43 WHEN 'SL' THEN 43 ELSE 42 END;
    INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour, is_system)
    SELECT bl::bundesland_type, v_name, v_desc, ('berufsabschluss')::qualification_category_type, v_rate, true
    WHERE NOT EXISTS (SELECT 1 FROM qualifications q2 WHERE q2.bundesland = bl::bundesland_type AND q2.name = v_name);

    -- Diabetesberater/in DDG
    v_name := 'Diabetesberater (DDG)';
    v_desc := 'Zertifizierte/r Diabetesberater/in nach DDG-Richtlinien (Deutsche Diabetes Gesellschaft)';
    v_cat  := 'zusatzqualifikation';
    v_rate := CASE bl WHEN 'HH' THEN 57 WHEN 'BE' THEN 56 WHEN 'NW' THEN 56 WHEN 'BW' THEN 56 WHEN 'HE' THEN 55 WHEN 'BY' THEN 55 WHEN 'HB' THEN 56 WHEN 'SH' THEN 55 WHEN 'NI' THEN 56 WHEN 'RP' THEN 55 WHEN 'SL' THEN 55 ELSE 53 END;
    INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour, is_system)
    SELECT bl::bundesland_type, v_name, v_desc, ('zusatzqualifikation')::qualification_category_type, v_rate, true
    WHERE NOT EXISTS (SELECT 1 FROM qualifications q2 WHERE q2.bundesland = bl::bundesland_type AND q2.name = v_name);

    -- Praxisanleiter/in Pflege
    v_name := 'Praxisanleiter Pflege';
    v_desc := 'Zertifizierte/r Praxisanleiter/in in der Pflege (berufspädagogische Zusatzqualifikation)';
    v_cat  := 'fortbildung';
    v_rate := CASE bl WHEN 'HH' THEN 56 WHEN 'BE' THEN 55 WHEN 'NW' THEN 56 WHEN 'BW' THEN 55 WHEN 'HE' THEN 55 WHEN 'BY' THEN 55 WHEN 'HB' THEN 55 WHEN 'SH' THEN 54 WHEN 'NI' THEN 55 WHEN 'RP' THEN 54 WHEN 'SL' THEN 54 ELSE 54 END;
    INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour, is_system)
    SELECT bl::bundesland_type, v_name, v_desc, ('fortbildung')::qualification_category_type, v_rate, true
    WHERE NOT EXISTS (SELECT 1 FROM qualifications q2 WHERE q2.bundesland = bl::bundesland_type AND q2.name = v_name);

  END LOOP;
END $$;