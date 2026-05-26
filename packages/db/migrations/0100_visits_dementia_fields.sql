-- Migration 0100: Add dementia_note and mood_status to visits table
-- Issue: GRAAAAAA-2860 — [BE] DNQP Demenz: Schema, API & Events — ambulant
-- These fields were added to the Drizzle schema but the ALTER TABLE migration was missing.

-- Create mood_status enum type if not exists (also created in 0099, guarded)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'mood_status') THEN
    CREATE TYPE mood_status AS ENUM ('happy', 'calm', 'anxious', 'agitated', 'depressed', 'neutral', 'unknown');
  END IF;
END $$;

-- Add dementia_note column to visits table
ALTER TABLE visits ADD COLUMN IF NOT EXISTS dementia_note TEXT;

-- Add mood_status column to visits table
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'visits' AND column_name = 'mood_status'
  ) THEN
    ALTER TABLE visits ADD COLUMN mood_status mood_status;
  END IF;
END $$;
