-- TI + eVO Module — migration 0023
-- Creates all Telematik-Infrastruktur tables (SMC-B onboarding, KIM inbox/outbox)
-- and the eVO (Elektronische Verordnung) table for FHIR prescription processing.
-- Mandatory for §37 SGB V HKP and Heil-/Hilfsmittel prescriptions by July 2026.

-- ───────────────────────────────────────────────────────────────────────────────
-- ENUMs
-- ───────────────────────────────────────────────────────────────────────────────

DO $$ BEGIN
CREATE TYPE "ti_onboarding_status" AS ENUM (
  'not_started',
  'smcb_beantragt',
  'smcb_erteilt',
  'ti_aktiv',
  'suspended'
);
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE TYPE "smcb_antrag_status" AS ENUM (
  'entwurf',
  'eingereicht',
  'in_bearbeitung',
  'genehmigt',
  'abgelehnt',
  'storniert'
);
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE TYPE "smcb_antrag_anbieter" AS ENUM (
  'd_trust',
  'medisign'
);
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE TYPE "kim_nachricht_richtung" AS ENUM (
  'outbound',
  'inbound'
);
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE TYPE "kim_nachricht_status" AS ENUM (
  'pending',
  'sent',
  'delivered',
  'read',
  'failed'
);
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE TYPE "evo_verordnungstyp" AS ENUM (
  'hilfsmittel',
  'heilmittel',
  'verbandsmittel',
  'hkp'
);
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE TYPE "evo_status" AS ENUM (
  'eingegangen',
  'bearbeitet',
  'abgerechnet',
  'abgelaufen',
  'storniert'
);
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- ti_einrichtungen — TI onboarding status per tenant
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "ti_einrichtungen" (
  "id"                          text PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id"                   text NOT NULL UNIQUE REFERENCES "tenants"("id") ON DELETE CASCADE,
  "onboarding_status"           "ti_onboarding_status" NOT NULL DEFAULT 'not_started',
  "smcb_inhaber"                varchar(255),
  "smcb_ik_nummer"              varchar(9),
  "smcb_aussteller_anbieter"    varchar(50),
  "smcb_ausgestellt_am"         timestamptz,
  "smcb_gueltig_bis"            timestamptz,
  "kim_adresse"                 varchar(255),
  "kim_adresse_aktiviert_am"    timestamptz,
  "gateway_partner"             varchar(100),
  "gateway_konfiguriert"        boolean NOT NULL DEFAULT false,
  "gateway_konfiguriert_am"     timestamptz,
  "vzd_registriert"             boolean NOT NULL DEFAULT false,
  "vzd_registriert_am"          timestamptz,
  "created_at"                  timestamptz NOT NULL DEFAULT now(),
  "updated_at"                  timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- ti_smcb_antraege — SMC-B application tracking
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "ti_smcb_antraege" (
  "id"                        text PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id"                 text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "anbieter"                  "smcb_antrag_anbieter" NOT NULL,
  "status"                    "smcb_antrag_status" NOT NULL DEFAULT 'entwurf',
  "einrichtungsname"          varchar(255) NOT NULL,
  "ik_nummer"                 varchar(9) NOT NULL,
  "ansprechpartner_name"      varchar(200),
  "ansprechpartner_email"     varchar(255),
  "ansprechpartner_telefon"   varchar(30),
  "referenz_nummer"           varchar(100),
  "eingereicht_am"            timestamptz,
  "bescheid_am"               timestamptz,
  "ablehnungsgrund"           text,
  "notizen"                   text,
  "created_at"                timestamptz NOT NULL DEFAULT now(),
  "updated_at"                timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "ti_smcb_antraege_tenant_idx"
  ON "ti_smcb_antraege" ("tenant_id");
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- ti_kim_nachrichten — KIM message inbox/outbox
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "ti_kim_nachrichten" (
  "id"                      text PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id"               text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "richtung"                "kim_nachricht_richtung" NOT NULL,
  "status"                  "kim_nachricht_status" NOT NULL DEFAULT 'pending',
  "absender_kim"            varchar(255) NOT NULL,
  "empfaenger_kim"          varchar(255) NOT NULL,
  "betreff"                 varchar(500) NOT NULL,
  "nachricht_body"          text NOT NULL,
  "anhaenge"                jsonb,
  "gateway_message_id"      varchar(255),
  "gateway_fehler_code"     varchar(50),
  "gateway_fehler_text"     text,
  "sende_versuche_anzahl"   integer NOT NULL DEFAULT 0,
  "gesendet_am"             timestamptz,
  "empfangen_am"            timestamptz,
  "gelesen_am"              timestamptz,
  "created_at"              timestamptz NOT NULL DEFAULT now(),
  "updated_at"              timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "ti_kim_nachrichten_tenant_richtung_idx"
  ON "ti_kim_nachrichten" ("tenant_id", "richtung");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "ti_kim_nachrichten_tenant_status_idx"
  ON "ti_kim_nachrichten" ("tenant_id", "status");
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- evo_verordnungen — parsed FHIR eVO prescriptions
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "evo_verordnungen" (
  "id"                    text PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id"             text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "patient_id"            text REFERENCES "patients"("id") ON DELETE SET NULL,
  "kim_nachricht_id"      text REFERENCES "ti_kim_nachrichten"("id") ON DELETE SET NULL,
  "verordnungstyp"        "evo_verordnungstyp" NOT NULL,
  "status"                "evo_status" NOT NULL DEFAULT 'eingegangen',
  "fhir_bundle_id"        varchar(100),
  "fhir_profile"          varchar(255),
  "ausstelldatum"         timestamptz,
  "gueltig_bis"           timestamptz,
  "versicherten_nummer"   varchar(30),
  "arzt_lanr"             varchar(9),
  "arzt_name"             varchar(255),
  "arzt_bsnr"             varchar(9),
  "fhir_raw_json"         jsonb,
  "notizen"               text,
  "bearbeitet_von"        text,
  "bearbeitet_am"         timestamptz,
  "abgerechnet_am"        timestamptz,
  "created_at"            timestamptz NOT NULL DEFAULT now(),
  "updated_at"            timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "evo_verordnungen_tenant_status_idx"
  ON "evo_verordnungen" ("tenant_id", "status");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "evo_verordnungen_patient_idx"
  ON "evo_verordnungen" ("tenant_id", "patient_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "evo_verordnungen_fhir_bundle_idx"
  ON "evo_verordnungen" ("fhir_bundle_id")
  WHERE "fhir_bundle_id" IS NOT NULL;
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- Row-Level Security
-- ───────────────────────────────────────────────────────────────────────────────

ALTER TABLE "ti_einrichtungen" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ti_smcb_antraege" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ti_kim_nachrichten" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "evo_verordnungen" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "ti_einrichtungen_tenant_isolation"
  ON "ti_einrichtungen"
  USING (tenant_id = COALESCE(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK (tenant_id = COALESCE(current_setting('app.current_tenant_id', true), ''));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "ti_smcb_antraege_tenant_isolation"
  ON "ti_smcb_antraege"
  USING (tenant_id = COALESCE(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK (tenant_id = COALESCE(current_setting('app.current_tenant_id', true), ''));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "ti_kim_nachrichten_tenant_isolation"
  ON "ti_kim_nachrichten"
  USING (tenant_id = COALESCE(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK (tenant_id = COALESCE(current_setting('app.current_tenant_id', true), ''));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "evo_verordnungen_tenant_isolation"
  ON "evo_verordnungen"
  USING (tenant_id = COALESCE(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK (tenant_id = COALESCE(current_setting('app.current_tenant_id', true), ''));
EXCEPTION WHEN others THEN null;
END $$;