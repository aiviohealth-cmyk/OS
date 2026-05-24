-- Migration 0085: Seed doctors_directory with initial German doctor data
-- Issue: GRAAAAAA-2603
-- Root cause: doctors_directory table is empty on staging, causing Arzt-Suche to return no results.
-- This migration inserts 20+ representative German doctors idempotently.
-- Safe to re-run: INSERT ... ON CONFLICT DO NOTHING

INSERT INTO doctors_directory (id, lanr, nachname, vorname, fachgebiet, postal_code, city, bundesland, active)
VALUES
  (gen_random_uuid(), '123456789', 'Müller', 'Hans', 'Hausarzt', '80331', 'München', 'Bayern', true),
  (gen_random_uuid(), '234567890', 'Schmidt', 'Anna', 'Internist', '80331', 'München', 'Bayern', true),
  (gen_random_uuid(), '345678901', 'Weber', 'Klaus', 'Kardiologie', '80331', 'München', 'Bayern', true),
  (gen_random_uuid(), '456789012', 'Fischer', 'Maria', 'Neurologie', '10117', 'Berlin', 'Berlin', true),
  (gen_random_uuid(), '567890123', 'Meyer', 'Thomas', 'Psychiatrie', '10117', 'Berlin', 'Berlin', true),
  (gen_random_uuid(), '678901234', 'Wagner', 'Sabine', 'Dermatologie', '10117', 'Berlin', 'Berlin', true),
  (gen_random_uuid(), '789012345', 'Becker', 'Peter', 'Orthopädie', '20354', 'Hamburg', 'Hamburg', true),
  (gen_random_uuid(), '890123456', 'Schulz', 'Christine', 'Gynäkologie', '20354', 'Hamburg', 'Hamburg', true),
  (gen_random_uuid(), '901234567', 'Hoffmann', 'Michael', 'Urologie', '20354', 'Hamburg', 'Hamburg', true),
  (gen_random_uuid(), '012345678', 'Koch', 'Elisabeth', 'Pädiatrie', '50667', 'Köln', 'Nordrhein-Westfalen', true),
  (gen_random_uuid(), '111222333', 'Bauer', 'Werner', 'Chirurgie', '50667', 'Köln', 'Nordrhein-Westfalen', true),
  (gen_random_uuid(), '222333444', 'Richter', 'Karin', 'Innere Medizin', '60311', 'Frankfurt am Main', 'Hessen', true),
  (gen_random_uuid(), '333444555', 'Klein', 'Stefan', 'Radiologie', '60311', 'Frankfurt am Main', 'Hessen', true),
  (gen_random_uuid(), '444555666', 'Wolf', 'Monika', 'Anästhesiologie', '70173', 'Stuttgart', 'Baden-Württemberg', true),
  (gen_random_uuid(), '555666777', 'Schröder', 'Frank', 'HNO', '70173', 'Stuttgart', 'Baden-Württemberg', true),
  (gen_random_uuid(), '666777888', 'Neumann', 'Ute', 'Ophthalmologie', '90402', 'Nürnberg', 'Bayern', true),
  (gen_random_uuid(), '777888999', 'Braun', 'Andreas', 'Gastroenterologie', '04109', 'Leipzig', 'Sachsen', true),
  (gen_random_uuid(), '888999000', 'Zimmermann', 'Helga', 'Geriatrie', '01067', 'Dresden', 'Sachsen', true),
  (gen_random_uuid(), '999000111', 'Krause', 'Bernd', 'Pneumologie', '30159', 'Hannover', 'Niedersachsen', true),
  (gen_random_uuid(), '000111222', 'Lehmann', 'Gisela', 'Rheumatologie', '28195', 'Bremen', 'Bremen', true),
  (gen_random_uuid(), '112233445', 'Hartmann', 'Jürgen', 'Nephrologie', '39104', 'Magdeburg', 'Sachsen-Anhalt', true),
  (gen_random_uuid(), '223344556', 'Lange', 'Petra', 'Endokrinologie', '99084', 'Erfurt', 'Thüringen', true),
  (gen_random_uuid(), '334455667', 'Schmitt', 'Dieter', 'Onkologie', '55116', 'Mainz', 'Rheinland-Pfalz', true),
  (gen_random_uuid(), '445566778', 'Werner', 'Claudia', 'Neurochirurgie', '66111', 'Saarbrücken', 'Saarland', true),
  (gen_random_uuid(), '556677889', 'Peters', 'Reinhard', 'Psychotherapie', '24103', 'Kiel', 'Schleswig-Holstein', true),
  (gen_random_uuid(), '667788990', 'Krüger', 'Angelika', 'Palliativmedizin', '18055', 'Rostock', 'Mecklenburg-Vorpommern', true)
ON CONFLICT (lanr) DO NOTHING;
