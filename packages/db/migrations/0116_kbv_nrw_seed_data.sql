-- Migration: 0116_kbv_nrw_seed_data
-- Issue: GRAAAAAA-9685
-- Description: Seed NRW doctors for KBV Arztsuche demo (Warstein, Soest, Arnsberg, Hamm, Paderborn, Düsseldorf, Köln, Bonn)

INSERT INTO "doctors_directory" ("lanr", "bsnr", "vorname", "nachname", "fachgebiet", "street", "postal_code", "city", "phone", "bundesland")
VALUES
  -- Warstein (59581) - Hausarzt, Internist, Orthopäde
  ('123456789', '123456789', 'Michael', 'Müller', 'Allgemeinmedizin', 'Hauptstraße 45', '59581', 'Warstein', '02902-12345', 'Nordrhein-Westfalen'),
  ('123456790', '123456790', 'Dr. Andreas', 'Schmidt', 'Innere Medizin', 'Soester Straße 12', '59581', 'Warstein', '02902-23456', 'Nordrhein-Westfalen'),
  ('123456791', '123456791', 'Dr. Thomas', 'Weber', 'Orthopädie', 'Kirchplatz 8', '59581', 'Warstein', '02902-34567', 'Nordrhein-Westfalen'),
  
  -- Soest (59494)
  ('234567890', '234567890', 'Prof. Dr. Hans', 'Fischer', 'Allgemeinmedizin', 'Westenstraße 23', '59494', 'Soest', '02921-12345', 'Nordrhein-Westfalen'),
  ('234567891', '234567891', 'Petra', 'Schäfer', 'Kinderheilkunde', 'Bürgerstraße 56', '59494', 'Soest', '02921-23456', 'Nordrhein-Westfalen'),
  
  -- Arnsberg (59821)
  ('345678901', '345678901', 'Dr. Klaus', 'Hoffmann', 'Chirurgie', 'Arnsberger Straße 78', '59821', 'Arnsberg', '02931-12345', 'Nordrhein-Westfalen'),
  ('345678902', '345678902', 'Monika', 'Becker', 'Allgemeinmedizin', 'Marktplatz 15', '59821', 'Arnsberg', '02931-23456', 'Nordrhein-Westfalen'),
  
  -- Hamm (59065)
  ('456789012', '456789012', 'Dr. Rainer', 'Koch', 'Kardiologie', 'Weststraße 34', '59065', 'Hamm', '02381-12345', 'Nordrhein-Westfalen'),
  ('456789013', '456789013', 'Sabine', 'Richter', 'Dermatologie', 'Oststraße 89', '59065', 'Hamm', '02381-23456', 'Nordrhein-Westfalen'),
  
  -- Paderborn (33098)
  ('567890123', '567890123', 'Prof. Dr. Jürgen', 'Schröder', 'Neurologie', 'Paderborner Straße 12', '33098', 'Paderborn', '05251-12345', 'Nordrhein-Westfalen'),
  ('567890124', '567890124', 'Dr. Ulrike', 'Zimmermann', 'Psychiatrie', 'Liboriberg 5', '33098', 'Paderborn', '05251-23456', 'Nordrhein-Westfalen'),
  
  -- Düsseldorf (40213)
  ('678901234', '678901234', 'Dr. Stefan', 'Krüger', 'Innere Medizin', 'Königsallee 45', '40213', 'Düsseldorf', '0211-12345', 'Nordrhein-Westfalen'),
  ('678901235', '678901235', 'Dr. Claudia', 'Lehmann', 'HNO', 'Schadowstraße 78', '40213', 'Düsseldorf', '0211-23456', 'Nordrhein-Westfalen'),
  
  -- Köln (50667)
  ('789012345', '789012345', 'Prof. Dr. Martin', 'Braun', 'Onkologie', 'Hohe Straße 23', '50667', 'Köln', '0221-12345', 'Nordrhein-Westfalen'),
  ('789012346', '789012346', 'Dr. Gabriele', 'Hartmann', 'Gynäkologie', 'Schildergasse 56', '50667', 'Köln', '0221-23456', 'Nordrhein-Westfalen'),
  
  -- Bonn (53111)
  ('890123456', '890123456', 'Dr. Wolfgang', 'Werner', 'Radiologie', 'Bonngasse 12', '53111', 'Bonn', '0228-12345', 'Nordrhein-Westfalen'),
  ('890123457', '890123457', 'Dr. Angelika', 'Sommer', 'Augenheilkunde', 'Münsterplatz 34', '53111', 'Bonn', '0228-23456', 'Nordrhein-Westfalen')
ON CONFLICT ("lanr") DO NOTHING;
