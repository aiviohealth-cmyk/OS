-- Migration 0074: Rollback doctors schema
-- Issue: GRAAAAAA-2366

BEGIN;

DROP TABLE IF EXISTS patient_doctors;
DROP TABLE IF EXISTS doctors;

COMMIT;
