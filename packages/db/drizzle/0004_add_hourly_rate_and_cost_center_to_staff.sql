-- Add hourly_rate and cost_center columns to staff table
-- Based on GRAAAAAA-2343: Mitarbeiter-Stammdaten: DB-Migration + API für Vollkostensatz-Felder

-- Add hourly_rate column for Vollkostensatz (full cost rate billing)
ALTER TABLE "staff"
ADD COLUMN IF NOT EXISTS "hourly_rate" numeric(10, 4);

-- Add cost_center column for Kostenstelle (cost center assignment)
ALTER TABLE "staff"
ADD COLUMN IF NOT EXISTS "cost_center" varchar(50);

-- Create index for cost_center for filtering/grouping
CREATE INDEX IF NOT EXISTS "staff_cost_center_idx" ON "staff" ("cost_center");
