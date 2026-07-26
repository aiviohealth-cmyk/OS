-- Migration 0141: Ensure qualification_category_type enum has basiskompetenzen + spezialkompetenzen
-- Fix for: migration 0074 created qualification_category_type without these values,
-- and 0128's CREATE TYPE silently skipped (duplicate_object). 0139 then fails with
-- "invalid input value for enum qualification_category_type: basiskompetenzen".
-- This migration is the staging-side fix (0128 was already applied there).

ALTER TYPE qualification_category_type ADD VALUE IF NOT EXISTS 'basiskompetenzen';
ALTER TYPE qualification_category_type ADD VALUE IF NOT EXISTS 'spezialkompetenzen';
