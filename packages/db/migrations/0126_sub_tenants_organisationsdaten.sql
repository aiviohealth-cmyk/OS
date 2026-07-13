-- Migration 0126_sub_tenants_organisationsdaten.sql
-- Context: Add rechtsform and ik_nummer columns for mandant organisational data (GRAAAAAA-12045)

ALTER TABLE "sub_tenants"
  ADD COLUMN IF NOT EXISTS "rechtsform" varchar(100),
  ADD COLUMN IF NOT EXISTS "ik_nummer" varchar(20);