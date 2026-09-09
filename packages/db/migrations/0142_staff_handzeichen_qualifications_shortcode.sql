-- Migration 0142: Add handzeichen to staff + shortcode to qualifications
-- GRAAAAAA-14421: Mitarbeitenden-API: handzeichen/qualifikationen[]/mobil pruefen und ergaenzen

ALTER TABLE staff
  ADD COLUMN IF NOT EXISTS handzeichen varchar(3);

COMMENT ON COLUMN staff.handzeichen IS '2-3 character sign for staff member, fallback to initials';

ALTER TABLE qualifications
  ADD COLUMN IF NOT EXISTS shortcode varchar(10);

COMMENT ON COLUMN qualifications.shortcode IS 'Handoff display code (e.g. PPFK, PFK, PFA LG3) for staff-tab rendering';
