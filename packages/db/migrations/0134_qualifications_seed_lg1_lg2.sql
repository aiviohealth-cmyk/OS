-- Migration 0134: Qualifikationskatalog Seed — LG1, LG2, Pflegehilfskraft, Hauswirtschaftskraft
-- Ergänzt 0131 mit 4 weiteren Qualifikationstypen für alle 16 Bundesländer (GRAAAAAA-12880)
-- Idempotent: INSERT … WHERE NOT EXISTS guard

DO $$ DECLARE bl text; BEGIN
  FOREACH bl IN ARRAY ARRAY['BW','BY','BE','BB','HB','HH','HE','MV','NI','NW','RP','SL','SN','ST','SH','TH'] LOOP
    INSERT INTO qualifications (bundesland, name, description, recommended_vollkostensatz_eur_per_hour)
    SELECT bl::bundesland_type, name, description, rate
    FROM (VALUES
      ('Leistungsgruppe 1 (LG1)',   'Grundpflege, Körperpflege, einfache medizinische Leistungen',        CASE bl WHEN 'HH' THEN 32 WHEN 'BE' THEN 31 WHEN 'NW' THEN 31 WHEN 'HB' THEN 30 WHEN 'HE' THEN 30 WHEN 'BW' THEN 30 WHEN 'BY' THEN 30 WHEN 'SH' THEN 30 WHEN 'NI' THEN 29 WHEN 'RP' THEN 29 WHEN 'SL' THEN 29 ELSE 27 END),
      ('Leistungsgruppe 2 (LG2)',   'Erweiterte Grundpflege, Behandlungspflege § 37 Abs. 1 SGB V',        CASE bl WHEN 'HH' THEN 40 WHEN 'BE' THEN 39 WHEN 'NW' THEN 39 WHEN 'BW' THEN 38 WHEN 'HE' THEN 38 WHEN 'BY' THEN 38 WHEN 'HB' THEN 37 WHEN 'SH' THEN 37 WHEN 'NI' THEN 37 WHEN 'RP' THEN 36 WHEN 'SL' THEN 36 ELSE 34 END),
      ('Pflegehilfskraft',           'Ungelernte Hilfskraft, Stufe unterhalb Pflegefachassistenz',          CASE bl WHEN 'HH' THEN 24 WHEN 'BE' THEN 23 WHEN 'NW' THEN 23 WHEN 'HB' THEN 22 WHEN 'HE' THEN 22 WHEN 'BW' THEN 22 WHEN 'BY' THEN 22 WHEN 'SH' THEN 22 WHEN 'NI' THEN 21 WHEN 'RP' THEN 21 WHEN 'SL' THEN 21 ELSE 19 END),
      ('Hauswirtschaftskraft',       'Hauswirtschaftliche Tätigkeiten, Einkauf, Reinigung',                CASE bl WHEN 'HH' THEN 22 WHEN 'BE' THEN 21 WHEN 'NW' THEN 21 WHEN 'HB' THEN 20 WHEN 'HE' THEN 20 WHEN 'BW' THEN 20 WHEN 'BY' THEN 20 WHEN 'SH' THEN 20 WHEN 'NI' THEN 19 WHEN 'RP' THEN 19 WHEN 'SL' THEN 19 ELSE 17 END)
    ) AS v(name, description, rate)
    WHERE NOT EXISTS (
      SELECT 1 FROM qualifications q2
      WHERE q2.bundesland = bl::bundesland_type AND q2.name = v.name
    );
  END LOOP;
END $$;
