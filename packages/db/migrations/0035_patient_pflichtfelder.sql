-- Migration: Patient Pflichtfelder für Recht/Abrechnung (GRAAAAAA-1039)
-- 18 mandatory fields for SGB XI/V billing compliance and MDK audit readiness

CREATE TYPE "vertreter_typ" AS ENUM ('betreuer', 'vorsorgevollmacht', 'elternteil', 'keine');
CREATE TYPE "kostentraeger_typ" AS ENUM ('gkv', 'pkv', 'beihilfe', 'selbstzahler');
CREATE TYPE "kassengruppe" AS ENUM ('aok', 'bkk', 'ersatzkasse', 'ikk', 'sonstige');

ALTER TABLE "patients"
  -- Hausarzt-Block (SGB V §37)
  ADD COLUMN IF NOT EXISTS "hausarzt_name" varchar(255),
  ADD COLUMN IF NOT EXISTS "hausarzt_adresse" varchar(255),
  ADD COLUMN IF NOT EXISTS "hausarzt_telefon" varchar(30),
  ADD COLUMN IF NOT EXISTS "hausarzt_fax" varchar(30),
  ADD COLUMN IF NOT EXISTS "lanr" varchar(9),
  -- Rechtliche Vertretung
  ADD COLUMN IF NOT EXISTS "rechtlicher_vertreter_name" varchar(255),
  ADD COLUMN IF NOT EXISTS "rechtlicher_vertreter_telefon" varchar(30),
  ADD COLUMN IF NOT EXISTS "vertreter_typ" "vertreter_typ",
  ADD COLUMN IF NOT EXISTS "bevollmaechtigter_name" varchar(255),
  ADD COLUMN IF NOT EXISTS "bevollmaechtigter_telefon" varchar(30),
  ADD COLUMN IF NOT EXISTS "betreuungsbeschluss_referenz" varchar(100),
  -- Abrechnung / Versicherung
  ADD COLUMN IF NOT EXISTS "kostentraeger_typ" "kostentraeger_typ",
  ADD COLUMN IF NOT EXISTS "kassengruppe" "kassengruppe",
  ADD COLUMN IF NOT EXISTS "zuzahlungsbefreiung" boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "zuzahlungsbefreiung_bis" date,
  ADD COLUMN IF NOT EXISTS "genehmigungsnummer" varchar(50),
  ADD COLUMN IF NOT EXISTS "genehmigte_stunden_pro_woche" numeric(5, 2),
  -- Identität / DSGVO (DTA §302)
  ADD COLUMN IF NOT EXISTS "versicherten_gruppen_schluessel" varchar(20),
  ADD COLUMN IF NOT EXISTS "bewertungsinstanz" varchar(100);
