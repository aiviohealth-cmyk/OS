-- Migration 0009: Create visits table
-- Visits represent scheduled care appointments linking patients, staff, and tours.
-- service_records.visit_id gets a proper FK after this table exists.

CREATE TYPE "public"."visit_status" AS ENUM('scheduled', 'in_progress', 'completed', 'cancelled', 'missed');--> statement-breakpoint

CREATE TABLE "visits" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" text NOT NULL,
	"tour_id" text,
	"patient_id" text NOT NULL,
	"staff_id" text NOT NULL,
	"scheduled_at" timestamp with time zone NOT NULL,
	"actual_checkin_at" timestamp with time zone,
	"actual_checkout_at" timestamp with time zone,
	"status" "visit_status" NOT NULL DEFAULT 'scheduled',
	"location_lat" integer,
	"location_lon" integer,
	"created_at" timestamp with time zone NOT NULL DEFAULT now(),
	"updated_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

ALTER TABLE "visits" ADD CONSTRAINT visits_tenant_id_fk FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT visits_patient_id_fk FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE restrict;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT visits_staff_id_fk FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE restrict;--> statement-breakpoint

-- Add FK from service_records.visit_id → visits.id (was previously unenforceable)
ALTER TABLE "service_records" ADD CONSTRAINT service_records_visit_id_fk FOREIGN KEY ("visit_id") REFERENCES "visits"("id") ON DELETE set null;--> statement-breakpoint

-- RLS
ALTER TABLE "visits" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "visits_rls_select" ON "visits" FOR SELECT
	USING ("tenant_id" = current_setting('app.tenant_id', false));--> statement-breakpoint
CREATE POLICY "visits_rls_insert" ON "visits" FOR INSERT
	WITH CHECK ("tenant_id" = current_setting('app.tenant_id', false));--> statement-breakpoint
CREATE POLICY "visits_rls_update" ON "visits" FOR UPDATE
	USING ("tenant_id" = current_setting('app.tenant_id', false));--> statement-breakpoint
CREATE POLICY "visits_rls_delete" ON "visits" FOR DELETE
	USING ("tenant_id" = current_setting('app.tenant_id', false));--> statement-breakpoint

-- Index for common query patterns
CREATE INDEX "visits_tenant_patient_idx" ON "visits" ("tenant_id", "patient_id");--> statement-breakpoint
CREATE INDEX "visits_tenant_staff_idx" ON "visits" ("tenant_id", "staff_id");--> statement-breakpoint
CREATE INDEX "visits_scheduled_at_idx" ON "visits" ("tenant_id", "scheduled_at");--> statement-breakpoint
