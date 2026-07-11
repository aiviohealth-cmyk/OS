-- Migration 0119_alter_doctors_vorname_nullable
-- Context: Allow NULL vorname in doctors table to match TypeScript schema and handle frontend null values
-- Related issue: GRAAAAAA-11553

ALTER TABLE doctors 
  ALTER COLUMN vorname DROP NOT NULL;

ALTER TABLE doctors 
  ALTER COLUMN titel DROP NOT NULL;
