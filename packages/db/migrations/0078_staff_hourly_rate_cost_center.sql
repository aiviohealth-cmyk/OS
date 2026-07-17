-- Migration 0076: Staff Vollkostensatz-Felder (hourly_rate + cost_center)
-- Issue: GRAAAAAA-2343

ALTER TABLE "staff"
ADD COLUMN IF NOT EXISTS "hourly_rate" numeric(10, 4);

ALTER TABLE "staff"
ADD COLUMN IF NOT EXISTS "cost_center" varchar(50);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "staff_cost_center_idx" ON "staff" ("cost_center");
