CREATE TYPE "public"."relationship_type" AS ENUM('legal_guardian', 'power_of_attorney', 'spouse', 'child', 'sibling', 'other_relative', 'friend', 'care_coordinator', 'court', 'chaplain', 'other');

CREATE TABLE IF NOT EXISTS "patient_contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" uuid NOT NULL,
	"organization_id" uuid NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"phone" text,
	"email" text,
	"address" jsonb,
	"relationship_type" "relationship_type" NOT NULL,
	"is_legal_guardian" boolean DEFAULT false,
	"guardian_task_areas" jsonb,
	"has_health_care_proxy" boolean DEFAULT false,
	"has_property_proxy" boolean DEFAULT false,
	"has_general_power_of_attorney" boolean DEFAULT false,
	"is_emergency_contact" boolean DEFAULT false,
	"emergency_contact_priority" integer,
	"is_primary_contact" boolean DEFAULT false,
	"is_billing_recipient" boolean DEFAULT false,
	"has_apartment_key" boolean DEFAULT false,
	"can_receive_health_info" boolean DEFAULT false,
	"consent_given" boolean DEFAULT false,
	"consent_date" timestamp with time zone,
	"is_active" boolean DEFAULT true,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);

ALTER TABLE "patient_contacts" ADD CONSTRAINT "patient_contacts_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "patient_contacts" ADD CONSTRAINT "patient_contacts_organization_id_tenants_id_fk" FOREIGN KEY ("organization_id") REFERENCES "tenants"("id") ON DELETE cascade ON UPDATE no action;
