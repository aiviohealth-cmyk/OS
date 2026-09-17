-- Migration 0146: Fix pill_bg_tint column type — varchar(7) → text
-- GRAAAAAA-15166: rgba-Werte sind 19–20 Zeichen, varchar(7) reicht nicht.
ALTER TABLE qualifikationskatalog ALTER COLUMN pill_bg_tint TYPE text;

-- Re-seed NRW entries (idempotent — ON CONFLICT DO NOTHING)
INSERT INTO qualifikationskatalog (bundesland, code, langform, pill_color_family, pill_text_color, pill_bg_color, pill_bg_tint, sort_order) VALUES
 ('NW','PPFK','Palliativ Pflegefachkraft','red','#B83A3A','#7C2727','rgba(184,58,58,.13)','01'),
 ('NW','PFK','Pflegefachkraft','blue','#3D4FAE','#2A3878','rgba(61,79,174,.13)','02'),
 ('NW','PFA LG3','Pflegefachassistenz','teal','#2A8C8C','#1E6363','rgba(42,140,140,.13)','03'),
 ('NW','MFA LG3','Medizinische*r Fachangestellte*r','teal','#2A8C8C','#1E6363','rgba(42,140,140,.13)','04'),
 ('NW','PH LG1','Pflegehelfer*in (LG1)','gray_dark','#4A5468','#2F3644','rgba(74,84,104,.13)','05'),
 ('NW','PH LG2','Pflegehelfer*in (LG2)','gray_dark','#4A5468','#2F3644','rgba(74,84,104,.13)','06'),
 ('NW','PA','Pflegeassistenz','gray_dark','#4A5468','#2F3644','rgba(74,84,104,.13)','07'),
 ('NW','PK','Pflegekraft','gray_dark','#4A5468','#2F3644','rgba(74,84,104,.13)','08'),
 ('NW','HWK','Hauswirtschaftskraft','yellow','#B87A1A','#7A4F0E','rgba(184,122,26,.13)','09'),
 ('NW','BK','Betreuungskraft','purple','#A0357A','#6E2554','rgba(160,53,122,.13)','10'),
 ('NW','AUS','in Ausbildung','gray','#6B7280','#374151','rgba(107,114,128,.13)','11'),
 ('NW','FSJ-BJD','FSJ / BFD','gray','#6B7280','#374151','rgba(107,114,128,.13)','12'),
 ('NW','KEINE','Keine Angabe','neutral',NULL,NULL,NULL,'99')
ON CONFLICT (bundesland, code) DO NOTHING;
