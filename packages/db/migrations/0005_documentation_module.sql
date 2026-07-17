-- Documentation Module Tables (Pflegedokumentation)
-- Phase 1: Core tables for structured nursing documentation with offline-first sync support

-- Enum types
CREATE TYPE "doc_type" AS ENUM ('SIS', 'CARE_PLAN', 'VISIT_NOTE', 'WOUND', 'MEDICATION', 'CUSTOM');
--> statement-breakpoint
CREATE TYPE "doc_status" AS ENUM ('DRAFT', 'FINAL', 'CORRECTED', 'ARCHIVED');
--> statement-breakpoint
CREATE TYPE "care_plan_status" AS ENUM ('ACTIVE', 'EXPIRED', 'SUPERSEDED');
--> statement-breakpoint
CREATE TYPE "voice_status" AS ENUM ('PENDING', 'PROCESSING', 'DONE', 'FAILED');
--> statement-breakpoint

-- Documentation Entries (Haupttabelle)
CREATE TABLE IF NOT EXISTS "doc_entries" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "patient_id" text NOT NULL REFERENCES "patients"("id") ON DELETE CASCADE,
  "doc_type" "doc_type" NOT NULL,
  "template_id" text,
  "created_by" text NOT NULL REFERENCES "staff"("id") ON DELETE RESTRICT,
  "signed_by" text REFERENCES "staff"("id") ON DELETE RESTRICT,
  "signed_at" timestamp with time zone,
  "content" jsonb NOT NULL DEFAULT '{}',
  "status" "doc_status" NOT NULL DEFAULT 'DRAFT',
  "client_id" varchar(36) UNIQUE,
  "deleted_at" timestamp with time zone,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "doc_entries_tenant_idx" ON "doc_entries" ("tenant_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "doc_entries_patient_idx" ON "doc_entries" ("patient_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "doc_entries_doc_type_idx" ON "doc_entries" ("doc_type");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "doc_entries_status_idx" ON "doc_entries" ("status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "doc_entries_created_at_idx" ON "doc_entries" ("created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "doc_entries_client_id_idx" ON "doc_entries" ("client_id");
--> statement-breakpoint

-- SIS Assessments (Strukturierte Informationssammlung)
CREATE TABLE IF NOT EXISTS "sis_assessments" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "patient_id" text NOT NULL REFERENCES "patients"("id") ON DELETE CASCADE,
  "assessment_date" date NOT NULL,
  "thematic_field_1" jsonb,
  "thematic_field_2" jsonb,
  "thematic_field_3" jsonb,
  "thematic_field_4" jsonb,
  "thematic_field_5" jsonb,
  "thematic_field_6" jsonb,
  "individual_risk" jsonb,
  "main_problem" text,
  "created_by" text NOT NULL REFERENCES "staff"("id") ON DELETE RESTRICT,
  "validated_by" text REFERENCES "staff"("id") ON DELETE RESTRICT,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "sis_assessments_tenant_idx" ON "sis_assessments" ("tenant_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "sis_assessments_patient_idx" ON "sis_assessments" ("patient_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "sis_assessments_date_idx" ON "sis_assessments" ("assessment_date");
--> statement-breakpoint

-- Care Plans (Maßnahmenpläne)
CREATE TABLE IF NOT EXISTS "care_plans" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "patient_id" text NOT NULL REFERENCES "patients"("id") ON DELETE CASCADE,
  "sis_id" text NOT NULL REFERENCES "sis_assessments"("id") ON DELETE RESTRICT,
  "valid_from" date NOT NULL,
  "valid_to" date,
  "status" "care_plan_status" NOT NULL DEFAULT 'ACTIVE',
  "created_by" text NOT NULL REFERENCES "staff"("id") ON DELETE RESTRICT,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "care_plans_tenant_idx" ON "care_plans" ("tenant_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "care_plans_patient_idx" ON "care_plans" ("patient_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "care_plans_status_idx" ON "care_plans" ("status");
--> statement-breakpoint

-- Care Plan Items (Einzelmaßnahmen)
CREATE TABLE IF NOT EXISTS "care_plan_items" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid(),
  "care_plan_id" text NOT NULL REFERENCES "care_plans"("id") ON DELETE CASCADE,
  "leistungskomplex_id" text REFERENCES "leistungskomplexe"("id") ON DELETE SET NULL,
  "description" text NOT NULL,
  "frequency" jsonb,
  "responsible_qualification" text,
  "sort_order" integer NOT NULL,
  "notes" text
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "care_plan_items_care_plan_idx" ON "care_plan_items" ("care_plan_id");
--> statement-breakpoint

-- Documentation Templates
CREATE TABLE IF NOT EXISTS "doc_templates" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" text REFERENCES "tenants"("id") ON DELETE CASCADE,
  "name" varchar(200) NOT NULL,
  "doc_type" "doc_type" NOT NULL,
  "schema" jsonb NOT NULL DEFAULT '{}',
  "default_content" jsonb,
  "is_system" boolean NOT NULL DEFAULT false,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "doc_templates_tenant_idx" ON "doc_templates" ("tenant_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "doc_templates_doc_type_idx" ON "doc_templates" ("doc_type");
--> statement-breakpoint

-- Voice Transcriptions (Phase 2 preparation)
CREATE TABLE IF NOT EXISTS "voice_transcriptions" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "doc_entry_id" text REFERENCES "doc_entries"("id") ON DELETE SET NULL,
  "audio_storage_key" text NOT NULL,
  "raw_transcript" text,
  "structured_output" jsonb,
  "status" "voice_status" NOT NULL DEFAULT 'PENDING',
  "created_by" text NOT NULL REFERENCES "staff"("id") ON DELETE RESTRICT,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "voice_transcriptions_tenant_idx" ON "voice_transcriptions" ("tenant_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "voice_transcriptions_status_idx" ON "voice_transcriptions" ("status");
--> statement-breakpoint

-- Row Level Security Policies (Multi-tenant isolation)
ALTER TABLE "doc_entries" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "sis_assessments" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "care_plans" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "care_plan_items" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "doc_templates" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "voice_transcriptions" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

-- RLS Policies for doc_entries
CREATE POLICY "tenant_isolation" ON "doc_entries"
  USING (tenant_id = current_setting('app.tenant_id'));
--> statement-breakpoint

-- RLS Policies for sis_assessments
CREATE POLICY "tenant_isolation" ON "sis_assessments"
  USING (tenant_id = current_setting('app.tenant_id'));
--> statement-breakpoint

-- RLS Policies for care_plans
CREATE POLICY "tenant_isolation" ON "care_plans"
  USING (tenant_id = current_setting('app.tenant_id'));
--> statement-breakpoint

-- RLS Policies for doc_templates
CREATE POLICY "tenant_isolation" ON "doc_templates"
  USING (tenant_id IS NULL OR tenant_id = current_setting('app.tenant_id'));
--> statement-breakpoint

-- RLS Policies for voice_transcriptions
CREATE POLICY "tenant_isolation" ON "voice_transcriptions"
  USING (tenant_id = current_setting('app.tenant_id'));
