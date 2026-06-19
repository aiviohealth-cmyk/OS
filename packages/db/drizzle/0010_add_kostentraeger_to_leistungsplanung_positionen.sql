-- Add kostentraeger enum type for Leistungsplanung positions
-- Based on GRAAAAAA-7234: Add kostentraeger field to leistungsplanung_positionen

-- Create enum type for cost carriers in Leistungsplanung
CREATE TYPE "public"."kostentraeger" AS ENUM('sgb_xi', 'sgb_v', 'sgb_xii', 'selbstzahler');

-- Add kostentraeger column to leistungsplanung_positionen table
ALTER TABLE "leistungsplanung_positionen"
ADD COLUMN IF NOT EXISTS "kostentraeger" "kostentraeger" NOT NULL DEFAULT 'sgb_xi';

-- Create index for performance on filtering by cost carrier
CREATE INDEX IF NOT EXISTS "leistungsplanung_positionen_kostentraeger_idx" ON "leistungsplanung_positionen" ("kostentraeger");
