-- Migration 0095: care_plans Freigabe-Status column repair
-- Context: Migration 0027 added lp_status + freigabe columns via a multi-column ALTER TABLE.
-- If the linked_estimate_id FK (references estimates) caused the statement to fail, all 5 columns
-- would be absent. This migration re-applies each column idempotently. GRAAAAAA-2668

DO $$ BEGIN ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS lp_status text NOT NULL DEFAULT 'draft'; EXCEPTION WHEN OTHERS THEN null; END $$;
DO $$ BEGIN ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS approved_by_user_id text; EXCEPTION WHEN OTHERS THEN null; END $$;
DO $$ BEGIN ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS approved_at timestamptz; EXCEPTION WHEN OTHERS THEN null; END $$;
DO $$ BEGIN ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS freigabe_note text; EXCEPTION WHEN OTHERS THEN null; END $$;
DO $$ BEGIN ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS linked_estimate_id text; EXCEPTION WHEN OTHERS THEN null; END $$;
