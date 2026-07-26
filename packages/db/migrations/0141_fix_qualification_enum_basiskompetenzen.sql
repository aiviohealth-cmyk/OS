-- Migration 0141: Ensure qualification_category_type enum has basiskompetenzen + spezialkompetenzen
-- Fix for: migration 0074 created qualification_category_type without these values,
-- and 0128's CREATE TYPE silently skipped (duplicate_object). 0139 then fails with
-- "invalid input value for enum qualification_category_type: basiskompetenzen".
-- MUST run before 0139 (see journal order). Statement-breakpoints ensure each ADD VALUE
-- commits before the next statement — PostgreSQL requires a commit between ADD VALUE and use.

ALTER TYPE qualification_category_type ADD VALUE IF NOT EXISTS 'basiskompetenzen';
--> statement-breakpoint
ALTER TYPE qualification_category_type ADD VALUE IF NOT EXISTS 'spezialkompetenzen';
--> statement-breakpoint
