-- Migration 0132_ti_connectivity.sql
-- Context: Add TI connectivity columns to tenants table (GRAAAAAA-12552 / GRAAAAAA-12298)
-- Note: REPAIR_SQL in migrate.ts covers staging drift (hash recorded but SQL never applied).

DO $$ BEGIN
  CREATE TYPE ti_gateway_provider AS ENUM ('rise', 'famedly', 'akquinet', 'eigener');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

ALTER TABLE tenants
  ADD COLUMN IF NOT EXISTS kim_address varchar(255),
  ADD COLUMN IF NOT EXISTS ti_gateway_provider ti_gateway_provider,
  ADD COLUMN IF NOT EXISTS smcb_card_id varchar(255),
  ADD COLUMN IF NOT EXISTS approved_kassen jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS billing_agency_name varchar(255),
  ADD COLUMN IF NOT EXISTS billing_agency_ik varchar(9);
