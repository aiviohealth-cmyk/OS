-- Migration 0084: Rollback
-- Drop employee_qualifications and qualifications tables

BEGIN;

DROP INDEX IF EXISTS idx_employee_qualifications_expires;
DROP INDEX IF EXISTS idx_employee_qualifications_qualification;
DROP INDEX IF EXISTS idx_employee_qualifications_staff;
DROP INDEX IF EXISTS idx_employee_qualifications_tenant;

DROP TABLE IF EXISTS employee_qualifications;

DROP INDEX IF EXISTS idx_qualifications_name;
DROP INDEX IF EXISTS idx_qualifications_category;
DROP INDEX IF EXISTS idx_qualifications_bundesland;

DROP TABLE IF EXISTS qualifications;

DROP TYPE IF EXISTS "qualification_category_type";
DROP TYPE IF EXISTS "bundesland_type";

COMMIT;
