-- Migration: Patient MDK-Audit-Felder (GRAAAAAA-1040)
-- 19 fields required for MDK QPR Ambulant audit compliance (effective 2026-07-01)

CREATE TYPE "mobilitaet" AS ENUM ('selbststaendig', 'eingeschraenkt', 'abhaengig', 'bettlaegerig');
CREATE TYPE "hygienebedarf" AS ENUM ('keine_besonderheiten', 'kontaktisolation', 'troepfchenisolation', 'vollschutz');
CREATE TYPE "ernaehrungsform" AS ENUM ('normal', 'sonde', 'partiell', 'parenteral');
CREATE TYPE "kommunikation" AS ENUM ('uneingeschraenkt', 'eingeschraenkt', 'nonverbal');
CREATE TYPE "kognitiver_status" AS ENUM ('orientiert', 'leicht_eingeschraenkt', 'mittel_eingeschraenkt', 'schwer_eingeschraenkt');
CREATE TYPE "sturzrisiko" AS ENUM ('niedrig', 'mittel', 'hoch');
CREATE TYPE "dekubitusrisiko" AS ENUM ('kein', 'niedrig', 'mittel', 'hoch');

ALTER TABLE "patients"
  -- Diagnosen & Medizin
  ADD COLUMN IF NOT EXISTS "icd_codes" jsonb,
  ADD COLUMN IF NOT EXISTS "allergien" jsonb,
  ADD COLUMN IF NOT EXISTS "kontraindikationen" text,
  ADD COLUMN IF NOT EXISTS "medikamente" jsonb,
  -- Pflegesituation / Versorgungslage
  ADD COLUMN IF NOT EXISTS "mobilitaet" "mobilitaet",
  ADD COLUMN IF NOT EXISTS "hilfsmittel" jsonb,
  ADD COLUMN IF NOT EXISTS "hygienebedarf" "hygienebedarf",
  ADD COLUMN IF NOT EXISTS "ernaehrungsform" "ernaehrungsform",
  ADD COLUMN IF NOT EXISTS "schluckstoerung" boolean,
  ADD COLUMN IF NOT EXISTS "kommunikation" "kommunikation",
  ADD COLUMN IF NOT EXISTS "kognitiver_status" "kognitiver_status",
  ADD COLUMN IF NOT EXISTS "sturzrisiko" "sturzrisiko",
  ADD COLUMN IF NOT EXISTS "dekubitusrisiko" "dekubitusrisiko",
  -- Erweiterte Rechtliche Vertretung
  ADD COLUMN IF NOT EXISTS "vorsorgevollmacht_datum" date,
  ADD COLUMN IF NOT EXISTS "patientenverfuegung_vorhanden" boolean,
  ADD COLUMN IF NOT EXISTS "patientenverfuegung_datum" date,
  ADD COLUMN IF NOT EXISTS "betreuungsgericht_bez" varchar(255),
  ADD COLUMN IF NOT EXISTS "betreuungsgericht_az" varchar(100),
  ADD COLUMN IF NOT EXISTS "naechster_angehoerige_name" varchar(255);
