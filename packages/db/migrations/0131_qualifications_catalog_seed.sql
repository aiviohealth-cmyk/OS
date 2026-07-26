-- Migration 0131: Qualifikationskatalog Seed-Daten §132a SGB V
-- Seed data for qualifications catalog covering all 16 German Bundesländer
-- Aligned with §132a Abs. 4 SGB V Rahmenverträge
-- Idempotent: ON CONFLICT DO NOTHING guards against re-insert from REPAIR_SQL (GRAAAAAA-12135)

INSERT INTO qualifications (bundesland, name, description, recommended_vollkostensatz_eur_per_hour) VALUES
-- Baden-Württemberg (BW)
('BW', 'Examinierte Pflegefachkraft', 'Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)', 45),
('BW', 'Pflegefachassistenz', 'Assistenzkraft in der Pflege mit grundlegender Qualifikation', 32),
('BW', 'Behandlungspflege §37 Abs. 2 SGB V', 'Qualifikation für Behandlungspflege nach SGB V', 48),
-- Bayern (BY)
('BY', 'Examinierte Pflegefachkraft', 'Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)', 45),
('BY', 'Pflegefachassistenz', 'Assistenzkraft in der Pflege mit grundlegender Qualifikation', 32),
('BY', 'Behandlungspflege §37 Abs. 2 SGB V', 'Qualifikation für Behandlungspflege nach SGB V', 48),
-- Berlin (BE)
('BE', 'Examinierte Pflegefachkraft', 'Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)', 46),
('BE', 'Pflegefachassistenz', 'Assistenzkraft in der Pflege mit grundlegender Qualifikation', 33),
('BE', 'Behandlungspflege §37 Abs. 2 SGB V', 'Qualifikation für Behandlungspflege nach SGB V', 49),
-- Brandenburg (BB)
('BB', 'Examinierte Pflegefachkraft', 'Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)', 42),
('BB', 'Pflegefachassistenz', 'Assistenzkraft in der Pflege mit grundlegender Qualifikation', 30),
('BB', 'Behandlungspflege §37 Abs. 2 SGB V', 'Qualifikation für Behandlungspflege nach SGB V', 45),
-- Bremen (HB)
('HB', 'Examinierte Pflegefachkraft', 'Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)', 44),
('HB', 'Pflegefachassistenz', 'Assistenzkraft in der Pflege mit grundlegender Qualifikation', 32),
('HB', 'Behandlungspflege §37 Abs. 2 SGB V', 'Qualifikation für Behandlungspflege nach SGB V', 47),
-- Hamburg (HH)
('HH', 'Examinierte Pflegefachkraft', 'Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)', 47),
('HH', 'Pflegefachassistenz', 'Assistenzkraft in der Pflege mit grundlegender Qualifikation', 34),
('HH', 'Behandlungspflege §37 Abs. 2 SGB V', 'Qualifikation für Behandlungspflege nach SGB V', 50),
-- Hessen (HE)
('HE', 'Examinierte Pflegefachkraft', 'Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)', 45),
('HE', 'Pflegefachassistenz', 'Assistenzkraft in der Pflege mit grundlegender Qualifikation', 32),
('HE', 'Behandlungspflege §37 Abs. 2 SGB V', 'Qualifikation für Behandlungspflege nach SGB V', 48),
-- Mecklenburg-Vorpommern (MV)
('MV', 'Examinierte Pflegefachkraft', 'Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)', 40),
('MV', 'Pflegefachassistenz', 'Assistenzkraft in der Pflege mit grundlegender Qualifikation', 29),
('MV', 'Behandlungspflege §37 Abs. 2 SGB V', 'Qualifikation für Behandlungspflege nach SGB V', 43),
-- Niedersachsen (NI)
('NI', 'Examinierte Pflegefachkraft', 'Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)', 44),
('NI', 'Pflegefachassistenz', 'Assistenzkraft in der Pflege mit grundlegender Qualifikation', 31),
('NI', 'Behandlungspflege §37 Abs. 2 SGB V', 'Qualifikation für Behandlungspflege nach SGB V', 47),
-- Nordrhein-Westfalen (NW)
('NW', 'Examinierte Pflegefachkraft', 'Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)', 46),
('NW', 'Pflegefachassistenz', 'Assistenzkraft in der Pflege mit grundlegender Qualifikation', 33),
('NW', 'Behandlungspflege §37 Abs. 2 SGB V', 'Qualifikation für Behandlungspflege nach SGB V', 49),
-- Rheinland-Pfalz (RP)
('RP', 'Examinierte Pflegefachkraft', 'Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)', 43),
('RP', 'Pflegefachassistenz', 'Assistenzkraft in der Pflege mit grundlegender Qualifikation', 31),
('RP', 'Behandlungspflege §37 Abs. 2 SGB V', 'Qualifikation für Behandlungspflege nach SGB V', 46),
-- Saarland (SL)
('SL', 'Examinierte Pflegefachkraft', 'Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)', 43),
('SL', 'Pflegefachassistenz', 'Assistenzkraft in der Pflege mit grundlegender Qualifikation', 31),
('SL', 'Behandlungspflege §37 Abs. 2 SGB V', 'Qualifikation für Behandlungspflege nach SGB V', 46),
-- Sachsen (SN)
('SN', 'Examinierte Pflegefachkraft', 'Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)', 41),
('SN', 'Pflegefachassistenz', 'Assistenzkraft in der Pflege mit grundlegender Qualifikation', 30),
('SN', 'Behandlungspflege §37 Abs. 2 SGB V', 'Qualifikation für Behandlungspflege nach SGB V', 44),
-- Sachsen-Anhalt (ST)
('ST', 'Examinierte Pflegefachkraft', 'Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)', 40),
('ST', 'Pflegefachassistenz', 'Assistenzkraft in der Pflege mit grundlegender Qualifikation', 29),
('ST', 'Behandlungspflege §37 Abs. 2 SGB V', 'Qualifikation für Behandlungspflege nach SGB V', 43),
-- Schleswig-Holstein (SH)
('SH', 'Examinierte Pflegefachkraft', 'Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)', 44),
('SH', 'Pflegefachassistenz', 'Assistenzkraft in der Pflege mit grundlegender Qualifikation', 32),
('SH', 'Behandlungspflege §37 Abs. 2 SGB V', 'Qualifikation für Behandlungspflege nach SGB V', 47),
-- Thüringen (TH)
('TH', 'Examinierte Pflegefachkraft', 'Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)', 41),
('TH', 'Pflegefachassistenz', 'Assistenzkraft in der Pflege mit grundlegender Qualifikation', 30),
('TH', 'Behandlungspflege §37 Abs. 2 SGB V', 'Qualifikation für Behandlungspflege nach SGB V', 44)
ON CONFLICT ON CONSTRAINT qualifications_bundesland_name_unique DO NOTHING;
