-- Migration 0066: Einsaetze Redesign (fixup from GRAAAAAA-1732 old schema)
-- Drops old tables + ENUMs, recreates with correct schema for unverplante_leistungen FK

DROP TABLE IF EXISTS einsatz_leistungen;
DROP TABLE IF EXISTS einsaetze;
DROP TYPE IF EXISTS start_typ;
DROP TYPE IF EXISTS einsatz_intervall;

CREATE TABLE IF NOT EXISTS "einsaetze" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "leistungsplanung_id" text NOT NULL REFERENCES "leistungsplanungen"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "zeitfenster_von" text NOT NULL,
  "zeitfenster_bis" text NOT NULL,
  "sort_order" integer NOT NULL DEFAULT 0,
  "created_at" timestamp with time zone NOT NULL DEFAULT NOW(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "einsatz_leistungen" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "einsatz_id" text NOT NULL REFERENCES "einsaetze"("id") ON DELETE CASCADE,
  "unverplante_leistung_id" text NOT NULL REFERENCES "unverplante_leistungen"("id") ON DELETE CASCADE,
  "wochentage" integer[] NOT NULL DEFAULT '{}',
  "sort_order" integer NOT NULL DEFAULT 0,
  "created_at" timestamp with time zone NOT NULL DEFAULT NOW(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT NOW()
);

-- Add unique constraints for upsert operations
ALTER TABLE "einsaetze"
  ADD CONSTRAINT "einsaetze_lp_name_unique" UNIQUE ("leistungsplanung_id", "name");

ALTER TABLE "einsatz_leistungen"
  ADD CONSTRAINT "einsatz_leistungen_einsatz_ul_unique" UNIQUE ("einsatz_id", "unverplante_leistung_id");

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "einsaetze_tenant_idx" ON "einsaetze" ("tenant_id");
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "einsaetze_leistungsplanung_idx" ON "einsaetze" ("leistungsplanung_id");
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "einsatz_leistungen_tenant_idx" ON "einsatz_leistungen" ("tenant_id");
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "einsatz_leistungen_einsatz_idx" ON "einsatz_leistungen" ("einsatz_id");
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "einsatz_leistungen_unverplante_idx" ON "einsatz_leistungen" ("unverplante_leistung_id");
