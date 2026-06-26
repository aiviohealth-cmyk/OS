-- Add missing location fields to gkv_directory table
-- These fields exist in the Drizzle schema but were missing from migration 0047
ALTER TABLE gkv_directory
  ADD COLUMN IF NOT EXISTS street VARCHAR(255),
  ADD COLUMN IF NOT EXISTS postal_code VARCHAR(10),
  ADD COLUMN IF NOT EXISTS city VARCHAR(100);
