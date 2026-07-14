-- Migration 0084: Add dienstkennung column to ti_kim_nachrichten
-- Issue: GRAAAAAA-12295
-- KIM messages carry a service identifier (Dienstkennung) in the X-KIM-Dienstkennung header
-- that classifies the message type (eArztbrief, §105-Abrechnung, etc.)

BEGIN;

ALTER TABLE ti_kim_nachrichten ADD COLUMN IF NOT EXISTS dienstkennung varchar(100);

COMMIT;