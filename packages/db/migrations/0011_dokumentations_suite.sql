-- Dokumentations-Suite (GRAAAAAA-343) — migration 0011
-- Adds: vital_signs, expert_assessments, wound_documentation
-- Depends on: 0000_initial.sql (tenants), 0001_stammdaten.sql (patients, staff)

-- Enum: expert standard types per DNQP
DO $$ BEGIN
CREATE TYPE "public"."expert_standard_type" AS ENUM(
  'DEKUBITUS',
  'STURZ',
  'ERNAEHRUNG',
  'SCHMERZ',
  'KONTINENZ',
  'WUNDEN'
);
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

-- Enum: risk level for assessments
DO $$ BEGIN
CREATE TYPE "public"."risk_level" AS ENUM('LOW', 'MEDIUM', 'HIGH');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

-- Vital Signs (Vitalwerte)
CREATE TABLE IF NOT EXISTS "vital_signs" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "patient_id" text NOT NULL REFERENCES "patients"("id") ON DELETE CASCADE,
  "recorded_by" text NOT NULL REFERENCES "staff"("id") ON DELETE RESTRICT,
  "recorded_at" timestamp with time zone NOT NULL DEFAULT now(),
  "systolic_bp" integer,
  "diastolic_bp" integer,
  "pulse" integer,
  "temperature" numeric(4,1),
  "blood_glucose" numeric(5,1),
  "o2_saturation" integer,
  "weight" numeric(5,2),
  "pain_nrs" integer CHECK (pain_nrs >= 0 AND pain_nrs <= 10),
  "notes" text,
  "client_id" varchar(36) UNIQUE,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "vital_signs_tenant_idx" ON "vital_signs" ("tenant_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "vital_signs_patient_idx" ON "vital_signs" ("patient_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "vital_signs_recorded_at_idx" ON "vital_signs" ("recorded_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "vital_signs_patient_time_idx" ON "vital_signs" ("patient_id", "recorded_at" DESC);
--> statement-breakpoint

-- Expert Assessments (DNQP Expertenstandards)
-- Covers all 6 national nursing expert standards via jsonb data payload
CREATE TABLE IF NOT EXISTS "expert_assessments" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "patient_id" text NOT NULL REFERENCES "patients"("id") ON DELETE CASCADE,
  "standard_type" "expert_standard_type" NOT NULL,
  "assessment_date" date NOT NULL,
  "data" jsonb NOT NULL DEFAULT '{}',
  "score" numeric(5,2),
  "risk_level" "risk_level",
  "created_by" text NOT NULL REFERENCES "staff"("id") ON DELETE RESTRICT,
  "reviewed_by" text REFERENCES "staff"("id") ON DELETE SET NULL,
  "reviewed_at" timestamp with time zone,
  "client_id" varchar(36) UNIQUE,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "expert_assessments_tenant_idx" ON "expert_assessments" ("tenant_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "expert_assessments_patient_idx" ON "expert_assessments" ("patient_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "expert_assessments_standard_type_idx" ON "expert_assessments" ("standard_type");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "expert_assessments_patient_type_idx" ON "expert_assessments" ("patient_id", "standard_type");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "expert_assessments_date_idx" ON "expert_assessments" ("assessment_date");
--> statement-breakpoint

-- Wound Documentation (Wunddokumentation)
CREATE TABLE IF NOT EXISTS "wound_documentation" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "patient_id" text NOT NULL REFERENCES "patients"("id") ON DELETE CASCADE,
  "wound_location" text NOT NULL,
  "wound_type" text NOT NULL,
  "assessment_date" date NOT NULL,
  "length_mm" integer,
  "width_mm" integer,
  "depth_mm" integer,
  "wound_stage" text,
  "exudate_type" text,
  "exudate_amount" text,
  "surrounding_tissue" text,
  "treatment_used" text,
  "dressing_type" text,
  "photo_storage_key" text,
  "notes" text,
  "created_by" text NOT NULL REFERENCES "staff"("id") ON DELETE RESTRICT,
  "reviewed_by" text REFERENCES "staff"("id") ON DELETE SET NULL,
  "client_id" varchar(36) UNIQUE,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "wound_documentation_tenant_idx" ON "wound_documentation" ("tenant_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "wound_documentation_patient_idx" ON "wound_documentation" ("patient_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "wound_documentation_date_idx" ON "wound_documentation" ("assessment_date");
--> statement-breakpoint

-- Row Level Security
ALTER TABLE "vital_signs" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "expert_assessments" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "wound_documentation" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "tenant_isolation" ON "vital_signs"
  USING (tenant_id = current_setting('app.tenant_id'));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "tenant_isolation" ON "expert_assessments"
  USING (tenant_id = current_setting('app.tenant_id'));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "tenant_isolation" ON "wound_documentation"
  USING (tenant_id = current_setting('app.tenant_id'));
EXCEPTION WHEN others THEN null;
END $$;