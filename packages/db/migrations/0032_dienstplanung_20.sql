-- Dienstplanung 2.0 migrations
-- A: shifts.tour_id FK
-- B: staff_documents table
-- C: staff_private_appointments table
-- D: tenant_config feature flags

-- Migration A: add tour_id FK to shifts
ALTER TABLE "shifts" ADD COLUMN "tour_id" text REFERENCES "tours"("id") ON DELETE SET NULL;--> statement-breakpoint

-- Migration B: staff_documents
CREATE TYPE "public"."staff_document_type" AS ENUM('arbeitsvertrag', 'lohnabrechnung', 'zeugnis', 'sonstiges');--> statement-breakpoint

CREATE TABLE "staff_documents" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" text NOT NULL,
  "staff_id" text NOT NULL,
  "document_type" "staff_document_type" NOT NULL,
  "filename" varchar(255) NOT NULL,
  "storage_key" text NOT NULL,
  "uploaded_at" timestamp with time zone NOT NULL DEFAULT now(),
  "uploaded_by_user_id" text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

ALTER TABLE "staff_documents" ADD CONSTRAINT staff_documents_tenant_id_fk FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade;--> statement-breakpoint
ALTER TABLE "staff_documents" ADD CONSTRAINT staff_documents_staff_id_fk FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE cascade;--> statement-breakpoint
ALTER TABLE "staff_documents" ADD CONSTRAINT staff_documents_user_id_fk FOREIGN KEY ("uploaded_by_user_id") REFERENCES "users"("id") ON DELETE set null;--> statement-breakpoint

CREATE INDEX "staff_documents_tenant_staff_idx" ON "staff_documents" ("tenant_id", "staff_id");--> statement-breakpoint

ALTER TABLE "staff_documents" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

CREATE POLICY "staff_documents_tenant_isolation" ON "staff_documents"
  USING (tenant_id = current_setting('app.current_tenant_id', true));--> statement-breakpoint

-- Migration C: staff_private_appointments
CREATE TABLE "staff_private_appointments" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" text NOT NULL,
  "staff_id" text NOT NULL,
  "appointment_date" date NOT NULL,
  "start_time" time,
  "end_time" time,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

ALTER TABLE "staff_private_appointments" ADD CONSTRAINT staff_private_appointments_tenant_id_fk FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade;--> statement-breakpoint
ALTER TABLE "staff_private_appointments" ADD CONSTRAINT staff_private_appointments_staff_id_fk FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE cascade;--> statement-breakpoint

CREATE INDEX "staff_private_appointments_tenant_staff_idx" ON "staff_private_appointments" ("tenant_id", "staff_id");--> statement-breakpoint
CREATE INDEX "staff_private_appointments_date_idx" ON "staff_private_appointments" ("tenant_id", "appointment_date");--> statement-breakpoint

ALTER TABLE "staff_private_appointments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

CREATE POLICY "staff_private_appointments_tenant_isolation" ON "staff_private_appointments"
  USING (tenant_id = current_setting('app.current_tenant_id', true));--> statement-breakpoint

-- Migration D: tenant_config feature flags
ALTER TABLE "tenant_config" ADD COLUMN "auto_scheduling_enabled" boolean NOT NULL DEFAULT true;--> statement-breakpoint
ALTER TABLE "tenant_config" ADD COLUMN "self_service_availability_enabled" boolean NOT NULL DEFAULT true;--> statement-breakpoint
