-- Migration: Vehicle Tour Relations (GRAAAAAA-1974)
-- Adds vehicle_id to tours table and tour_id to vehicle_logbook table

-- ───────────────────────────────────────────────────────────────────────────────
-- tours: Add vehicle_id column
-- ───────────────────────────────────────────────────────────────────────────────

ALTER TABLE "tours"
  ADD COLUMN IF NOT EXISTS "vehicle_id" TEXT REFERENCES vehicles(id) ON DELETE SET NULL;
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "tours_vehicle_id_idx"
  ON "tours" ("vehicle_id");
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- vehicle_logbook: Add tour_id column
-- ───────────────────────────────────────────────────────────────────────────────

ALTER TABLE "vehicle_logbook"
  ADD COLUMN IF NOT EXISTS "tour_id" TEXT REFERENCES tours(id) ON DELETE SET NULL;
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "vehicle_logbook_tour_id_idx"
  ON "vehicle_logbook" ("tour_id");
--> statement-breakpoint
