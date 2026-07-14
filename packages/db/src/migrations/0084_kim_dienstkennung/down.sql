-- Migration 0084: Remove dienstkennung column from ti_kim_nachrichten

BEGIN;

ALTER TABLE ti_kim_nachrichten DROP COLUMN IF EXISTS dienstkennung;

COMMIT;