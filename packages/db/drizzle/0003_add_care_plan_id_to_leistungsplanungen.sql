-- Add care_plan_id column to leistungsplanungen table
-- Based on GRAAAAAA-1779: Add explicit FK connection between Leistungsplanung and Maßnahmenplan (care_plans)

-- Add nullable care_plan_id column with FK reference to care_plans.id
ALTER TABLE "leistungsplanungen"
ADD COLUMN IF NOT EXISTS "care_plan_id" text REFERENCES "care_plans"("id") ON DELETE SET NULL;

-- Create index for performance on joins
CREATE INDEX IF NOT EXISTS "leistungsplanungen_care_plan_id_idx" ON "leistungsplanungen" ("care_plan_id");
