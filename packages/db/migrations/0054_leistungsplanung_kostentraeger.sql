-- Leistungsplanung Positionen: Kostenträger-Diskriminator (GRAAAAAA-1782)
-- Adds: kostentraegerId, budgetArt, genehmigungsnummer to leistungsplanung_positionen
-- Depends on: 0021_leistungsplanung_entwurf_freigabe, 0003_billing_module (kostentraeger)

-- ── Enums ────────────────────────────────────────────────────────────────────

CREATE TYPE "public"."budget_art" AS ENUM(
  'sachleistung',
  'entlastungsbetrag',
  'verhinderungspflege',
  'kurzzeitpflege',
  'hkp',
  'selbstzahler'
);
--> statement-breakpoint

-- ── leistungsplanung_positionen: Add columns ─────────────────────────────────

ALTER TABLE "leistungsplanung_positionen"
  ADD COLUMN "kostentraeger_id" text REFERENCES "kostentraeger"("id") ON DELETE SET NULL;
--> statement-breakpoint

ALTER TABLE "leistungsplanung_positionen"
  ADD COLUMN "budget_art" "budget_art";
--> statement-breakpoint

ALTER TABLE "leistungsplanung_positionen"
  ADD COLUMN "genehmigungsnummer" text;
--> statement-breakpoint

-- ── Indexes ──────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS "idx_lp_positionen_kostentraeger"
  ON "leistungsplanung_positionen"("kostentraeger_id")
  WHERE "kostentraeger_id" IS NOT NULL;
--> statement-breakpoint
