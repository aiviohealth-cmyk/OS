CREATE TYPE "public"."equipment_type" AS ENUM('wheelchair', 'walker', 'bed', 'commode', 'shower_chair', 'hospital_bed', 'oxygen_equipment', 'suction_equipment', 'other');
--> statement-breakpoint
CREATE TYPE "public"."equipment_status" AS ENUM('present', 'applied', 'missing');
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "equipment_checklist" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid(),
	"tenant_id" text NOT NULL,
	"client_id" text NOT NULL,
	"equipment_type" "equipment_type" NOT NULL,
	"status" "equipment_status" DEFAULT 'missing' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "equipment_checklist_unique_client_equipment" UNIQUE("client_id","equipment_type")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "equipment_checklist" ADD CONSTRAINT "equipment_checklist_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "equipment_checklist" ADD CONSTRAINT "equipment_checklist_client_id_patients_id_fk" FOREIGN KEY ("client_id") REFERENCES "patients"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "equipment_checklist_tenant_idx" ON "equipment_checklist" USING btree ("tenant_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "equipment_checklist_client_idx" ON "equipment_checklist" USING btree ("client_id");
