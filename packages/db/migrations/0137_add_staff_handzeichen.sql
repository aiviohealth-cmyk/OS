-- Migration 0137_add_staff_handzeichen
-- Context: Add handzeichen (initials/short code) column to staff table for staff tab display
-- Related issue: GRAAAAAA-14421

ALTER TABLE staff ADD COLUMN IF NOT EXISTS handzeichen varchar(3);
