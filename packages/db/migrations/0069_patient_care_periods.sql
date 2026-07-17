-- Migration: 0069_patient_care_periods
-- Issue: GRAAAAAA-2070
-- Description: Add patient_care_periods table for tracking Versorgung-zeiträume

-- Create patient_care_periods table
CREATE TABLE IF NOT EXISTS "patient_care_periods" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" text NOT NULL REFERENCES "patients"("id") ON DELETE CASCADE,
	"start_date" date NOT NULL,
	"end_date" date,
	"reason_for_interruption" text,
	"created_at" timestamp with time zone NOT NULL DEFAULT now()
);

-- Create index on patient_id for faster lookups
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "patient_care_periods_patient_id_idx" ON "patient_care_periods" ("patient_id");

-- Create index on start_date for sorting
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "patient_care_periods_start_date_idx" ON "patient_care_periods" ("start_date" DESC);
