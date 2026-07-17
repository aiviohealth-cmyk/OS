-- Migration 0087: DNQP Demenz - Dementia Profiles and Care Continuity
-- Issue: GRAAAAAA-2860 — [BE] DNQP Demenz: Schema, API & Events — ambulant
-- Creates dementia_profiles and care_continuity tables
-- Adds mood_status enum and fields to visits table
-- Adds tandem_care to contact_relationship enum

-- Add tandem_care to contact_relationship enum
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'contact_relationship') AND
     NOT EXISTS (SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE e.enumlabel = 'tandem_care' AND t.typname = 'contact_relationship') THEN
    ALTER TYPE contact_relationship ADD VALUE 'tandem_care';
  END IF;
END $$;

-- Create mood_status enum type
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'mood_status') THEN
    CREATE TYPE mood_status AS ENUM ('happy', 'calm', 'anxious', 'agitated', 'depressed', 'neutral', 'unknown');
  END IF;
END $$;

-- Create dementia_profiles table
CREATE TABLE IF NOT EXISTS dementia_profiles (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  cognitive_score INTEGER,
  assessment_date DATE NOT NULL,
  assessed_by TEXT NOT NULL REFERENCES staff(id) ON DELETE RESTRICT,
  biography_data JSONB,
  interventions JSONB,
  next_assessment_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- Create index on dementia_profiles for tenant + client lookup
CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_dementia_profiles_client_tenant 
  ON dementia_profiles(client_id, tenant_id) 
  WHERE deleted_at IS NULL;

-- Create care_continuity table
CREATE TABLE IF NOT EXISTS care_continuity (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  primary_caregiver_id TEXT NOT NULL REFERENCES staff(id) ON DELETE RESTRICT,
  active_since DATE,
  change_alert_enabled BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- Create index on care_continuity for tenant + client lookup
CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_care_continuity_client_tenant 
  ON care_continuity(client_id, tenant_id) 
  WHERE deleted_at IS NULL;

-- Create tour_protocol_entries table for documenting visits with dementia-specific fields
CREATE TABLE IF NOT EXISTS tour_protocol_entries (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  tour_id TEXT REFERENCES tours(id) ON DELETE SET NULL,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  visit_date DATE NOT NULL,
  dementia_note TEXT,
  mood_status mood_status,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create index on tour_protocol_entries for tenant + tour/patient lookup
CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_tour_protocol_entries_tour_tenant 
  ON tour_protocol_entries(tour_id, tenant_id);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_tour_protocol_entries_patient_tenant 
  ON tour_protocol_entries(patient_id, tenant_id);

-- Create index for care_continuity primary_caregiver lookup
CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_care_continuity_primary_caregiver
  ON care_continuity(primary_caregiver_id);

-- Add dementia fields to visits table (issue: GRAAAAAA-2860)
ALTER TABLE visits ADD COLUMN IF NOT EXISTS dementia_note TEXT;
ALTER TABLE visits ADD COLUMN IF NOT EXISTS mood_status mood_status;
