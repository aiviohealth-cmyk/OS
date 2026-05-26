DO $$ BEGIN
  CREATE TYPE "public"."plan_source" AS ENUM('sis', 'hkp_verordnung', 'pflegevertrag', 'kostenvoranschlag', 'manuell');
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."hkp_status" AS ENUM('active', 'expired', 'expiring_soon', 'none');
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."skin_status" AS ENUM('ok', 'redness', 'lesion', 'decubitus_1', 'decubitus_2', 'decubitus_3', 'decubitus_4');
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."narcotic_administration_status" AS ENUM('administered', 'cancelled', 'error');
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "angehoerige_access" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" text NOT NULL,
	"email" text NOT NULL,
	"consent_date" timestamp with time zone NOT NULL,
	"consent_documented_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "biography" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" text NOT NULL,
	"client_id" text NOT NULL,
	"lebensgeschichte" text,
	"vorlieben" jsonb,
	"ressourcen" text,
	"kommunikation" text,
	"soziales_netz" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "biography_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"biography_id" uuid NOT NULL,
	"feld" text NOT NULL,
	"inhalt" text NOT NULL,
	"autor_typ" text NOT NULL,
	"timestamp" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "caregiver_education" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"education_date" date NOT NULL,
	"topic" text NOT NULL,
	"attendee" text NOT NULL,
	"comprehension_confirmed" boolean DEFAULT false NOT NULL,
	"educated_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "skin_assessments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"assessment_date" date NOT NULL,
	"regions" jsonb,
	"risk_factors" jsonb,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "skin_photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"skin_assessment_id" uuid,
	"photo_url" text NOT NULL,
	"taken_at" timestamp with time zone NOT NULL,
	"consent_confirmed" boolean DEFAULT false NOT NULL,
	"consent_type" text,
	"taken_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "narcotic_administrations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" text NOT NULL,
	"prescription_id" uuid NOT NULL,
	"praeparat_name" text NOT NULL,
	"wirkstoff" text NOT NULL,
	"menge" numeric(10, 2) NOT NULL,
	"einheit" text NOT NULL,
	"zeitpunkt" timestamp with time zone NOT NULL,
	"status" "narcotic_administration_status" DEFAULT 'administered' NOT NULL,
	"pflegekraft_id" uuid NOT NULL,
	"pflegekraft_signatur" text NOT NULL,
	"notizen" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "narcotic_prescriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" text NOT NULL,
	"hkp_verordnung_id" uuid NOT NULL,
	"praeparat_name" text NOT NULL,
	"wirkstoff" text NOT NULL,
	"menge" numeric(10, 2) NOT NULL,
	"einheit" text NOT NULL,
	"dosierung" text NOT NULL,
	"verordnungsdatum" timestamp with time zone DEFAULT now() NOT NULL,
	"gueltig_ab" timestamp with time zone NOT NULL,
	"gueltig_bis" timestamp with time zone NOT NULL,
	"apotheken_id" text,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "patients" ADD COLUMN IF NOT EXISTS "hkp_status" "hkp_status";--> statement-breakpoint
ALTER TABLE "patients" ADD COLUMN IF NOT EXISTS "hkp_expiry_date" date;--> statement-breakpoint
ALTER TABLE "patient_assessments" ADD COLUMN IF NOT EXISTS "interval_days" numeric(5);--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "angehoerige_access" ADD CONSTRAINT "angehoerige_access_client_id_patients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "angehoerige_access" ADD CONSTRAINT "angehoerige_access_consent_documented_by_staff_id_fk" FOREIGN KEY ("consent_documented_by") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "biography" ADD CONSTRAINT "biography_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "biography" ADD CONSTRAINT "biography_client_id_patients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "biography_entry" ADD CONSTRAINT "biography_entry_biography_id_biography_id_fk" FOREIGN KEY ("biography_id") REFERENCES "public"."biography"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "caregiver_education" ADD CONSTRAINT "caregiver_education_client_id_patients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "caregiver_education" ADD CONSTRAINT "caregiver_education_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "caregiver_education" ADD CONSTRAINT "caregiver_education_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "caregiver_education" ADD CONSTRAINT "caregiver_education_educated_by_staff_id_fk" FOREIGN KEY ("educated_by") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "skin_assessments" ADD CONSTRAINT "skin_assessments_client_id_patients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "skin_assessments" ADD CONSTRAINT "skin_assessments_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "skin_assessments" ADD CONSTRAINT "skin_assessments_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "skin_assessments" ADD CONSTRAINT "skin_assessments_created_by_staff_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "skin_photos" ADD CONSTRAINT "skin_photos_client_id_patients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "skin_photos" ADD CONSTRAINT "skin_photos_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "skin_photos" ADD CONSTRAINT "skin_photos_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "skin_photos" ADD CONSTRAINT "skin_photos_skin_assessment_id_skin_assessments_id_fk" FOREIGN KEY ("skin_assessment_id") REFERENCES "public"."skin_assessments"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "skin_photos" ADD CONSTRAINT "skin_photos_taken_by_staff_id_fk" FOREIGN KEY ("taken_by") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "narcotic_administrations" ADD CONSTRAINT "narcotic_administrations_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "narcotic_administrations" ADD CONSTRAINT "narcotic_administrations_prescription_id_narcotic_prescriptions_id_fk" FOREIGN KEY ("prescription_id") REFERENCES "public"."narcotic_prescriptions"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "narcotic_prescriptions" ADD CONSTRAINT "narcotic_prescriptions_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "narcotic_prescriptions" ADD CONSTRAINT "narcotic_prescriptions_hkp_verordnung_id_hkp_verordnungen_id_fk" FOREIGN KEY ("hkp_verordnung_id") REFERENCES "public"."hkp_verordnungen"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null;
END $$;
