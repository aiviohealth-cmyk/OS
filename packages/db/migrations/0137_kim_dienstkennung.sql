-- Migration: 0129_kim_dienstkennung
-- Purpose: Add dienstkennung column to ti_kim_nachrichten for X-KIM-Dienstkennung header classification
-- Issue: GRAAAAAA-12295

ALTER TABLE ti_kim_nachrichten ADD COLUMN IF NOT EXISTS dienstkennung varchar(100);
