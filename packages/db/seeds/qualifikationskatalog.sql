-- Qualifikationskatalog gemäß §132a Abs. 4 SGB V
-- Alle 16 Bundesländer mit ihren spezifischen Rahmenverträgen
-- Stand: 2026

-- ============================================================================
-- BADEN-WÜRTTEMBERG (BW)
-- Rahmenvertrag nach § 132a SGB V über die Art, den Inhalt und den Umfang der Leistungen der Pflegeversicherung in der ambulanten Pflege
-- ============================================================================

INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour) VALUES
('BW', 'Pflegefachkraft', 'Ausgebildete Pflegefachkraft gemäß Pflegeberufegesetz (PflBG)', 'berufsabschluss', 4500),
('BW', 'Pflegehilfskraft', 'Kraft mit qualifizierter Pflegebasisausbildung', 'berufsabschluss', 3200),
('BW', 'Behandlungspflege § 37 SGB V', 'Zusatzqualifikation für Behandlungspflege nach § 37 SGB V', 'zusatzqualifikation', 5200),
('BW', 'Wundmanager ICW', 'Zertifizierte Wundmanagerin/Experte nach ICW-Standard', 'zusatzqualifikation', 5500),
('BW', 'Palliative Care', 'Zusatzqualifikation Palliativpflege', 'zusatzqualifikation', 5800),
('BW', 'Demenzberatung', 'Fachkraft für Demenzberatung und -begleitung', 'zusatzqualifikation', 5300),
('BW', 'Praxisanleiter Pflege', 'Zertifizierte Praxisanleitung in der Pflege', 'fortbildung', 5500),
('BW', 'Hygienebeauftragte Pflege', 'Hygienefachkraft für ambulante Pflegeeinrichtungen', 'fortbildung', 5400),
('BW', 'Ernährungsberatung', 'Zusatzqualifikation Ernährungsberatung in der Pflege', 'zusatzqualifikation', 5200),
('BW', 'Diabetesberatung DDG', 'Zertifizierte Diabetesberaterin DDG', 'zusatzqualifikation', 5600);

-- ============================================================================
-- BAYERN (BY)
-- Rahmenvertrag nach § 132a SGB V über die ambulante pflegerische Versorgung in Bayern
-- ============================================================================

INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour) VALUES
('BY', 'Pflegefachkraft', 'Pflegefachkraft nach Pflegeberufegesetz', 'berufsabschluss', 4500),
('BY', 'Pflegehilfskraft', 'Gelernte Pflegehilfskraft', 'berufsabschluss', 3100),
('BY', 'Gesundheits- und Krankenpfleger', 'Abschluss als Gesundheits- und Krankenpfleger (alt)', 'berufsabschluss', 4400),
('BY', 'Gesundheits- und Kinderkrankenpfleger', 'Abschluss als Kinderkrankenpfleger', 'berufsabschluss', 4500),
('BY', 'Altenpfleger', 'Staatlich geprüfte Altenpflegerin', 'berufsabschluss', 4400),
('BY', 'Fachkraft für Palliative Care', 'Zertifizierte Palliativfachkraft', 'zusatzqualifikation', 5800),
('BY', 'Wundexpertin ICW', 'Wundmanagerin nach ICW-Standard', 'zusatzqualifikation', 5500),
('BY', 'Demenzexpertin', 'Fachkraft Demenz mit Zertifikat', 'zusatzqualifikation', 5400),
('BY', 'Medikationsmanager', 'Zusatzqualifikation Medikationsmanagement', 'zusatzqualifikation', 5300),
('BY', 'Sturzprophylaxe', 'Fortbildung Sturzprävention', 'fortbildung', 5000);

-- ============================================================================
-- BERLIN (BE)
-- Rahmenvertrag nach § 132a SGB V für Berlin
-- ============================================================================

INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour) VALUES
('BE', 'Pflegefachkraft', 'Staatlich anerkannte Pflegefachkraft', 'berufsabschluss', 4600),
('BE', 'Pflegehilfskraft', 'Ausgebildete Pflegehilfskraft', 'berufsabschluss', 3300),
('BE', 'Behandlungspflege', 'Qualifikation Behandlungspflege SGB V', 'zusatzqualifikation', 5300),
('BE', 'Wundmanagement', 'Zertifizierte Wundmanagerin', 'zusatzqualifikation', 5600),
('BE', 'Palliativpflege', 'Palliative Care Zertifizierung', 'zusatzqualifikation', 5900),
('BE', 'Demenzcoach', 'Demenzberatung und -coaching', 'zusatzqualifikation', 5500),
('BE', 'Psychiatrische Pflege', 'Fachkraft psychiatrische Pflege', 'zusatzqualifikation', 5400),
('BE', 'Hygiene', 'Hygienebeauftragte Pflegeeinrichtung', 'fortbildung', 5300),
('BE', 'Qualitätsbeauftragte', 'Qualitätsmanagement in der Pflege', 'fortbildung', 5200),
('BE', 'Praxisanleiter', 'Praxisanleitung Pflege', 'fortbildung', 5500);

-- ============================================================================
-- BRANDENBURG (BB)
-- Rahmenvertrag nach § 132a SGB V für Brandenburg
-- ============================================================================

INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour) VALUES
('BB', 'Pflegefachkraft', 'Pflegefachkraft nach PflBG', 'berufsabschluss', 4400),
('BB', 'Pflegehilfskraft', 'Gelernte Pflegehilfskraft', 'berufsabschluss', 3100),
('BB', 'Altenpfleger', 'Staatlich geprüfte Altenpflegerin', 'berufsabschluss', 4300),
('BB', 'Krankenpfleger', 'Gesundheits- und Krankenpfleger', 'berufsabschluss', 4300),
('BB', 'Wundexperte', 'Wundmanagement Zertifizierung', 'zusatzqualifikation', 5400),
('BB', 'Palliativversorgung', 'Palliative Care Qualifikation', 'zusatzqualifikation', 5700),
('BB', 'Demenzberatung', 'Demenzberatung mit Zertifikat', 'zusatzqualifikation', 5300),
('BB', 'Ernährungsberatung', 'Ernährungsberatung Pflege', 'zusatzqualifikation', 5100),
('BB', 'Hygienebeauftragte', 'Hygiene in der Pflege', 'fortbildung', 5200),
('BB', 'Qualitätssicherung', 'QM in ambulanten Diensten', 'fortbildung', 5100);

-- ============================================================================
-- BREMEN (HB)
-- Rahmenvertrag nach § 132a SGB V für Bremen
-- ============================================================================

INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour) VALUES
('HB', 'Pflegefachkraft', 'Pflegefachkraft PflBG', 'berufsabschluss', 4500),
('HB', 'Pflegehilfskraft', 'Pflegehilfskraft qualifiziert', 'berufsabschluss', 3200),
('HB', 'Gesundheitspfleger', 'Gesundheits- und Krankenpfleger', 'berufsabschluss', 4400),
('HB', 'Wundmanager', 'Wundmanagement ICW', 'zusatzqualifikation', 5500),
('HB', 'Palliativfachkraft', 'Palliative Care', 'zusatzqualifikation', 5800),
('HB', 'Demenzexpertin', 'Demenz mit Zertifikat', 'zusatzqualifikation', 5400),
('HB', 'Diabetesberatung', 'Diabetesberatung DDG', 'zusatzqualifikation', 5600),
('HB', 'Hygiene', 'Hygienebeauftragte', 'fortbildung', 5300),
('HB', 'Praxisanleiter', 'Praxisanleitung', 'fortbildung', 5500),
('HB', 'Qualitätsmanagement', 'QM Pflege', 'fortbildung', 5200);

-- ============================================================================
-- HAMBURG (HH)
-- Rahmenvertrag nach § 132a SGB V für Hamburg
-- ============================================================================

INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour) VALUES
('HH', 'Pflegefachkraft', 'Pflegefachkraft nach PflBG', 'berufsabschluss', 4700),
('HH', 'Pflegehilfskraft', 'Qualifizierte Pflegehilfskraft', 'berufsabschluss', 3400),
('HH', 'Altenpfleger', 'Altenpflege Abschluss', 'berufsabschluss', 4600),
('HH', 'Krankenpfleger', 'Krankenpflege Abschluss', 'berufsabschluss', 4600),
('HH', 'Wundexpertin', 'Wundmanagement', 'zusatzqualifikation', 5700),
('HH', 'Palliativpflege', 'Palliative Care HH', 'zusatzqualifikation', 6000),
('HH', 'Demenzcoach', 'Demenzberatung', 'zusatzqualifikation', 5600),
('HH', 'Psychiatrische Pflege', 'Psychiatrische Qualifikation', 'zusatzqualifikation', 5500),
('HH', 'Hygiene', 'Hygiene Hamburg', 'fortbildung', 5400),
('HH', 'Praxisanleiter', 'Praxisanleitung HH', 'fortbildung', 5600);

-- ============================================================================
-- HESSEN (HE)
-- Rahmenvertrag nach § 132a SGB V für Hessen
-- ============================================================================

INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour) VALUES
('HE', 'Pflegefachkraft', 'Pflegefachkraft PflBG', 'berufsabschluss', 4500),
('HE', 'Pflegehilfskraft', 'Pflegehilfskraft', 'berufsabschluss', 3200),
('HE', 'Altenpfleger', 'Altenpflege HE', 'berufsabschluss', 4400),
('HE', 'Krankenpfleger', 'Krankenpflege HE', 'berufsabschluss', 4400),
('HE', 'Wundmanager', 'Wundmanagement ICW', 'zusatzqualifikation', 5500),
('HE', 'Palliativ Care', 'Palliativversorgung', 'zusatzqualifikation', 5800),
('HE', 'Demenz', 'Demenzexpertin', 'zusatzqualifikation', 5400),
('HE', 'Ernährung', 'Ernährungsberatung', 'zusatzqualifikation', 5200),
('HE', 'Hygiene', 'Hygiene HE', 'fortbildung', 5300),
('HE', 'Qualität', 'QM HE', 'fortbildung', 5200);

-- ============================================================================
-- MECKLENBURG-VORPOMMERN (MV)
-- Rahmenvertrag nach § 132a SGB V für Mecklenburg-Vorpommern
-- ============================================================================

INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour) VALUES
('MV', 'Pflegefachkraft', 'Pflegefachkraft', 'berufsabschluss', 4300),
('MV', 'Pflegehilfskraft', 'Pflegehilfskraft MV', 'berufsabschluss', 3000),
('MV', 'Altenpfleger', 'Altenpflege MV', 'berufsabschluss', 4200),
('MV', 'Krankenpfleger', 'Krankenpflege MV', 'berufsabschluss', 4200),
('MV', 'Wundexperte', 'Wundmanagement', 'zusatzqualifikation', 5300),
('MV', 'Palliativ', 'Palliative Care MV', 'zusatzqualifikation', 5600),
('MV', 'Demenz', 'Demenzberatung MV', 'zusatzqualifikation', 5200),
('MV', 'Hygiene', 'Hygiene MV', 'fortbildung', 5100),
('MV', 'Praxisanleiter', 'Praxisanleitung MV', 'fortbildung', 5400),
('MV', 'QM', 'Qualitätsmanagement MV', 'fortbildung', 5100);

-- ============================================================================
-- NIEDERSACHSEN (NI)
-- Rahmenvertrag nach § 132a SGB V für Niedersachsen
-- ============================================================================

INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour) VALUES
('NI', 'Pflegefachkraft', 'Pflegefachkraft PflBG', 'berufsabschluss', 4500),
('NI', 'Pflegehilfskraft', 'Pflegehilfskraft NI', 'berufsabschluss', 3200),
('NI', 'Altenpfleger', 'Altenpflege NI', 'berufsabschluss', 4400),
('NI', 'Krankenpfleger', 'Krankenpflege NI', 'berufsabschluss', 4400),
('NI', 'Wundmanager', 'Wundmanagement NI', 'zusatzqualifikation', 5500),
('NI', 'Palliativ', 'Palliative Care NI', 'zusatzqualifikation', 5800),
('NI', 'Demenz', 'Demenzexpertin NI', 'zusatzqualifikation', 5400),
('NI', 'Diabetes', 'Diabetesberatung NI', 'zusatzqualifikation', 5600),
('NI', 'Hygiene', 'Hygiene NI', 'fortbildung', 5300),
('NI', 'Praxisanleiter', 'Praxisanleitung NI', 'fortbildung', 5500);

-- ============================================================================
-- NORDRHEIN-WESTFALEN (NW)
-- Rahmenvertrag nach § 132a SGB V für Nordrhein-Westfalen
-- ============================================================================

INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour) VALUES
('NW', 'Pflegefachkraft', 'Pflegefachkraft PflBG NW', 'berufsabschluss', 4600),
('NW', 'Pflegehilfskraft', 'Pflegehilfskraft NW', 'berufsabschluss', 3300),
('NW', 'Altenpfleger', 'Altenpflege NW', 'berufsabschluss', 4500),
('NW', 'Krankenpfleger', 'Krankenpflege NW', 'berufsabschluss', 4500),
('NW', 'Wundexpertin', 'Wundmanagement NW', 'zusatzqualifikation', 5600),
('NW', 'Palliativ', 'Palliative Care NW', 'zusatzqualifikation', 5900),
('NW', 'Demenz', 'Demenzberatung NW', 'zusatzqualifikation', 5500),
('NW', 'Ernährung', 'Ernährungsberatung NW', 'zusatzqualifikation', 5300),
('NW', 'Hygiene', 'Hygiene NW', 'fortbildung', 5400),
('NW', 'Praxisanleiter', 'Praxisanleitung NW', 'fortbildung', 5600),
('NW', 'QM', 'Qualitätsmanagement NW', 'fortbildung', 5300);

-- ============================================================================
-- RHEINLAND-PFALZ (RP)
-- Rahmenvertrag nach § 132a SGB V für Rheinland-Pfalz
-- ============================================================================

INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour) VALUES
('RP', 'Pflegefachkraft', 'Pflegefachkraft RP', 'berufsabschluss', 4400),
('RP', 'Pflegehilfskraft', 'Pflegehilfskraft RP', 'berufsabschluss', 3100),
('RP', 'Altenpfleger', 'Altenpflege RP', 'berufsabschluss', 4300),
('RP', 'Krankenpfleger', 'Krankenpflege RP', 'berufsabschluss', 4300),
('RP', 'Wundmanager', 'Wundmanagement RP', 'zusatzqualifikation', 5400),
('RP', 'Palliativ', 'Palliative Care RP', 'zusatzqualifikation', 5700),
('RP', 'Demenz', 'Demenz RP', 'zusatzqualifikation', 5300),
('RP', 'Hygiene', 'Hygiene RP', 'fortbildung', 5200),
('RP', 'Praxisanleiter', 'Praxisanleitung RP', 'fortbildung', 5400),
('RP', 'QM', 'QM RP', 'fortbildung', 5100);

-- ============================================================================
-- SAARLAND (SL)
-- Rahmenvertrag nach § 132a SGB V für das Saarland
-- ============================================================================

INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour) VALUES
('SL', 'Pflegefachkraft', 'Pflegefachkraft SL', 'berufsabschluss', 4400),
('SL', 'Pflegehilfskraft', 'Pflegehilfskraft SL', 'berufsabschluss', 3100),
('SL', 'Altenpfleger', 'Altenpflege SL', 'berufsabschluss', 4300),
('SL', 'Krankenpfleger', 'Krankenpflege SL', 'berufsabschluss', 4300),
('SL', 'Wundexperte', 'Wundmanagement SL', 'zusatzqualifikation', 5400),
('SL', 'Palliativ', 'Palliative Care SL', 'zusatzqualifikation', 5700),
('SL', 'Demenz', 'Demenz SL', 'zusatzqualifikation', 5300),
('SL', 'Hygiene', 'Hygiene SL', 'fortbildung', 5200),
('SL', 'Praxisanleiter', 'Praxisanleitung SL', 'fortbildung', 5400),
('SL', 'QM', 'QM SL', 'fortbildung', 5100);

-- ============================================================================
-- SACHSEN (SN)
-- Rahmenvertrag nach § 132a SGB V für Sachsen
-- ============================================================================

INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour) VALUES
('SN', 'Pflegefachkraft', 'Pflegefachkraft SN', 'berufsabschluss', 4300),
('SN', 'Pflegehilfskraft', 'Pflegehilfskraft SN', 'berufsabschluss', 3000),
('SN', 'Altenpfleger', 'Altenpflege SN', 'berufsabschluss', 4200),
('SN', 'Krankenpfleger', 'Krankenpflege SN', 'berufsabschluss', 4200),
('SN', 'Wundmanager', 'Wundmanagement SN', 'zusatzqualifikation', 5300),
('SN', 'Palliativ', 'Palliative Care SN', 'zusatzqualifikation', 5600),
('SN', 'Demenz', 'Demenz SN', 'zusatzqualifikation', 5200),
('SN', 'Hygiene', 'Hygiene SN', 'fortbildung', 5100),
('SN', 'Praxisanleiter', 'Praxisanleitung SN', 'fortbildung', 5400),
('SN', 'QM', 'QM SN', 'fortbildung', 5000);

-- ============================================================================
-- SACHSEN-ANHALT (ST)
-- Rahmenvertrag nach § 132a SGB V für Sachsen-Anhalt
-- ============================================================================

INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour) VALUES
('ST', 'Pflegefachkraft', 'Pflegefachkraft ST', 'berufsabschluss', 4300),
('ST', 'Pflegehilfskraft', 'Pflegehilfskraft ST', 'berufsabschluss', 3000),
('ST', 'Altenpfleger', 'Altenpflege ST', 'berufsabschluss', 4200),
('ST', 'Krankenpfleger', 'Krankenpflege ST', 'berufsabschluss', 4200),
('ST', 'Wundexperte', 'Wundmanagement ST', 'zusatzqualifikation', 5300),
('ST', 'Palliativ', 'Palliative Care ST', 'zusatzqualifikation', 5600),
('ST', 'Demenz', 'Demenz ST', 'zusatzqualifikation', 5200),
('ST', 'Hygiene', 'Hygiene ST', 'fortbildung', 5100),
('ST', 'Praxisanleiter', 'Praxisanleitung ST', 'fortbildung', 5400),
('ST', 'QM', 'QM ST', 'fortbildung', 5000);

-- ============================================================================
-- SCHLESWIG-HOLSTEIN (SH)
-- Rahmenvertrag nach § 132a SGB V für Schleswig-Holstein
-- ============================================================================

INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour) VALUES
('SH', 'Pflegefachkraft', 'Pflegefachkraft SH', 'berufsabschluss', 4400),
('SH', 'Pflegehilfskraft', 'Pflegehilfskraft SH', 'berufsabschluss', 3100),
('SH', 'Altenpfleger', 'Altenpflege SH', 'berufsabschluss', 4300),
('SH', 'Krankenpfleger', 'Krankenpflege SH', 'berufsabschluss', 4300),
('SH', 'Wundmanager', 'Wundmanagement SH', 'zusatzqualifikation', 5400),
('SH', 'Palliativ', 'Palliative Care SH', 'zusatzqualifikation', 5700),
('SH', 'Demenz', 'Demenz SH', 'zusatzqualifikation', 5300),
('SH', 'Hygiene', 'Hygiene SH', 'fortbildung', 5200),
('SH', 'Praxisanleiter', 'Praxisanleitung SH', 'fortbildung', 5400),
('SH', 'QM', 'QM SH', 'fortbildung', 5100);

-- ============================================================================
-- THÜRINGEN (TH)
-- Rahmenvertrag nach § 132a SGB V für Thüringen
-- ============================================================================

INSERT INTO qualifications (bundesland, name, description, category, recommended_vollkostensatz_eur_per_hour) VALUES
('TH', 'Pflegefachkraft', 'Pflegefachkraft TH', 'berufsabschluss', 4300),
('TH', 'Pflegehilfskraft', 'Pflegehilfskraft TH', 'berufsabschluss', 3000),
('TH', 'Altenpfleger', 'Altenpflege TH', 'berufsabschluss', 4200),
('TH', 'Krankenpfleger', 'Krankenpflege TH', 'berufsabschluss', 4200),
('TH', 'Wundexperte', 'Wundmanagement TH', 'zusatzqualifikation', 5300),
('TH', 'Palliativ', 'Palliative Care TH', 'zusatzqualifikation', 5600),
('TH', 'Demenz', 'Demenz TH', 'zusatzqualifikation', 5200),
('TH', 'Hygiene', 'Hygiene TH', 'fortbildung', 5100),
('TH', 'Praxisanleiter', 'Praxisanleitung TH', 'fortbildung', 5400),
('TH', 'QM', 'QM TH', 'fortbildung', 5000);
