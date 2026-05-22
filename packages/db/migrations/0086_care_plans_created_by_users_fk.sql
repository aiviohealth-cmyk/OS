-- Fix care_plans.created_by FK: was referencing staff.id, must reference users.id
-- GRAAAAAA-2539
ALTER TABLE care_plans DROP CONSTRAINT IF EXISTS care_plans_created_by_staff_id_fk;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'care_plans_created_by_users_id_fk'
  ) THEN
    ALTER TABLE care_plans
      ADD CONSTRAINT care_plans_created_by_users_id_fk
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT;
  END IF;
END $$;
