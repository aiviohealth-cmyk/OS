-- Equipment Checklist for DNQP transitions
CREATE TYPE "public"."equipment_type" AS ENUM('wheelchair', 'walker', 'bed', 'commode', 'shower_chair', 'hospital_bed', 'oxygen_equipment', 'suction_equipment', 'other');--> statement-breakpoint
CREATE TYPE "public"."equipment_status" AS ENUM('present', 'applied', 'missing');--> statement-breakpoint

CREATE TABLE "public"."equipment_checklist" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" text NOT NULL REFERENCES "public"."tenants"("id") ON DELETE CASCADE,
  "client_id" text NOT NULL REFERENCES "public"."patients"("id") ON DELETE CASCADE,
  "equipment_type" equipment_type NOT NULL,
  "status" equipment_status NOT NULL DEFAULT 'missing',
  "notes" text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

CREATE INDEX "equipment_checklist_client_idx" ON "public"."equipment_checklist" USING btree ("client_id", "tenant_id");
