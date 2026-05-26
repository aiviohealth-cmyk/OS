-- Migration 0081: Equipment Checklist - Rollback
-- Issue: GRAAAAAA-3046

-- Drop equipment_checklist table
DROP TABLE IF EXISTS equipment_checklist;

-- Drop enums (if not used elsewhere)
DROP TYPE IF EXISTS equipment_type;
DROP TYPE IF EXISTS equipment_status;
