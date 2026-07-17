-- Migration: Trips (Fahrtenbuch) - GRAAAAAA-2289
-- Creates trips table for mileage log (Fahrtenbuch) with RLS

-- ───────────────────────────────────────────────────────────────────────────────
-- trips
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "trips" (
  "id"             TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id"      TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  "fahrzeug_id"    TEXT REFERENCES vehicles(id) ON DELETE SET NULL,
  "fahrer_id"      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  "datum"          DATE NOT NULL,
  "km_start"       INTEGER NOT NULL,
  "km_end"         INTEGER NOT NULL,
  "start_ort"      TEXT NOT NULL,
  "ziel_ort"       TEXT NOT NULL,
  "reisezweck"     TEXT NOT NULL,
  "tour_id"        TEXT REFERENCES tours(id) ON DELETE SET NULL,
  "created_at"     TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at"     TIMESTAMPTZ NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "trips_tenant_id_idx"
  ON "trips" ("tenant_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "trips_fahrzeug_id_idx"
  ON "trips" ("fahrzeug_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "trips_fahrer_id_idx"
  ON "trips" ("fahrer_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "trips_datum_idx"
  ON "trips" ("datum");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "trips_tour_id_idx"
  ON "trips" ("tour_id");
--> statement-breakpoint

ALTER TABLE "trips" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
  CREATE POLICY "trips_tenant_isolation"
    ON "trips"
    USING (
      "tenant_id" = current_setting('app.current_tenant_id', true)
    );
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
