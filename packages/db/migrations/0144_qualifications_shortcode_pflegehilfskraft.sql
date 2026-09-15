-- Migration 0144: Add shortcode 'PH' to Pflegehilfskraft for all Bundesländer
-- GRAAAAAA-14714: Missing shortcode causes empty pill cell for pflegehilfskraft role
-- Idempotent: UPDATE only when shortcode IS NULL
-- 'PH' does not collide with existing shortcodes (PPFK, PFK, PH LG1, PH LG2, HWK, BK, PK, PA, PFA LG3, MFA LG3, AUS, FSJ-BJD)

UPDATE qualifications SET shortcode = 'PH'
WHERE name = 'Pflegehilfskraft'
  AND shortcode IS NULL;
