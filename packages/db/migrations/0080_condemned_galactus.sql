-- GRAAAAAA-11770: Idempotency fix — CREATE TYPE guards, CREATE TABLE IF NOT EXISTS, ADD COLUMN IF NOT EXISTS, ADD CONSTRAINT DO guards, CREATE INDEX IF NOT EXISTS, DROP TYPE IF EXISTS
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'interruption_type') THEN CREATE TYPE "public"."interruption_type" AS ENUM('KRANKENHAUS', 'REHABILITATION', 'KURZZEITPFLEGE', 'URLAUB_KLIENT', 'SONSTIGES'); END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'care_transition_source_type') THEN CREATE TYPE "public"."care_transition_source_type" AS ENUM('hospital', 'other_service', 'self_care'); END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'care_transition_status') THEN CREATE TYPE "public"."care_transition_status" AS ENUM('planned', 'in_progress', 'completed', 'cancelled'); END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'care_transition_target_type') THEN CREATE TYPE "public"."care_transition_target_type" AS ENUM('home_care', 'assisted_living', 'nursing_home'); END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'hkp_genehmigung_status') THEN CREATE TYPE "public"."hkp_genehmigung_status" AS ENUM('ausstehend', 'genehmigt', 'abgelehnt'); END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'salutation_type') THEN CREATE TYPE "public"."salutation_type" AS ENUM('herr', 'frau', 'divers', 'keine_angabe'); END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'driver_license_class_type') THEN CREATE TYPE "public"."driver_license_class_type" AS ENUM('none', 'b', 'be', 'c1', 'c1e'); END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'primary_qualification_type') THEN CREATE TYPE "public"."primary_qualification_type" AS ENUM('pflegefachkraft', 'pflegehilfskraft', 'pflegeassistent', 'auszubildende', 'honorarkraft', 'sonstige'); END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'religious_affiliation_type') THEN CREATE TYPE "public"."religious_affiliation_type" AS ENUM('none', 'roman_catholic', 'protestant', 'jewish', 'islamic', 'free_church', 'other'); END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tax_class_type') THEN CREATE TYPE "public"."tax_class_type" AS ENUM('1', '2', '3', '4', '5', '6'); END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'pricing_model') THEN CREATE TYPE "public"."pricing_model" AS ENUM('fixed', 'per_minute'); END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'impf_typ_type') THEN CREATE TYPE "public"."impf_typ_type" AS ENUM('covid', 'hepatitis_b', 'masern', 'tuberkulose', 'influenza'); END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'qualification_category_type') THEN CREATE TYPE "public"."qualification_category_type" AS ENUM('berufsabschluss', 'zusatzqualifikation', 'fortbildung', 'impfnachweis', 'sprachnachweis'); END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'vehicle_logbook_reason') THEN CREATE TYPE "public"."vehicle_logbook_reason" AS ENUM('tour', 'maintenance', 'private_use', 'other'); END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'vehicle_logbook_status') THEN CREATE TYPE "public"."vehicle_logbook_status" AS ENUM('active', 'completed', 'cancelled'); END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'vehicle_driver_assignment_status') THEN CREATE TYPE "public"."vehicle_driver_assignment_status" AS ENUM('active', 'inactive'); END IF; END $$;--> statement-breakpoint
ALTER TYPE "public"."user_role" ADD VALUE IF NOT EXISTS 'pflegehilfe';--> statement-breakpoint
ALTER TYPE "public"."doc_type" ADD VALUE IF NOT EXISTS 'CARE_REPORT';--> statement-breakpoint
ALTER TYPE "public"."doc_type" ADD VALUE IF NOT EXISTS 'FALL_REPORT';--> statement-breakpoint
ALTER TYPE "public"."doc_type" ADD VALUE IF NOT EXISTS 'MEDICATION_ERROR_REPORT';--> statement-breakpoint
ALTER TYPE "public"."doc_type" ADD VALUE IF NOT EXISTS 'DOCTOR_INFO';--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "aki_leistungen" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"aki_vertrag_id" text,
	"service_date" date NOT NULL,
	"leistungsart" text NOT NULL,
	"duration_minutes" integer DEFAULT 0 NOT NULL,
	"billed_cents" integer,
	"leistungsnachweis_id" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "aki_vertraege" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"krankenkasse_ik" text NOT NULL,
	"krankenkasse_name" text NOT NULL,
	"vertragsnummer" text,
	"valid_from" date NOT NULL,
	"valid_until" date,
	"stundensatz_cents" integer,
	"beatmung_inv_cents" integer,
	"beatmung_niv_cents" integer,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "aki_vertraege_tenant_id_krankenkasse_ik_valid_from_unique" UNIQUE("tenant_id","krankenkasse_ik","valid_from")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "care_interruptions" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"patient_id" text NOT NULL,
	"care_period_id" text,
	"tenant_id" text NOT NULL,
	"type" "interruption_type" NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "care_transitions" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"client_id" text NOT NULL,
	"source_type" "care_transition_source_type" NOT NULL,
	"source_name" text,
	"source_contact_name" text,
	"source_contact_phone" varchar(20),
	"source_contact_email" varchar(255),
	"target_type" "care_transition_target_type" DEFAULT 'home_care' NOT NULL,
	"transition_date" date NOT NULL,
	"status" "care_transition_status" DEFAULT 'planned' NOT NULL,
	"reassessment_48h_required" boolean DEFAULT false NOT NULL,
	"reassessment_48h_completed" boolean DEFAULT false NOT NULL,
	"reassessment_48h_deadline" timestamp with time zone,
	"prescription_id" text,
	"notes" text,
	"discharge_summary" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "dementia_assessments" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"client_id" text NOT NULL,
	"assessment_date" date NOT NULL,
	"mini_cog_score" integer,
	"mmst_score" integer,
	"assessor_id" text NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "doctors" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"lanr" text,
	"nachname" text NOT NULL,
	"vorname" text NOT NULL,
	"fachgebiet" text,
	"strasse" text,
	"plz" text,
	"ort" text,
	"telefon" text,
	"fax" text,
	"bsnr" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "patient_doctors" (
	"patient_id" text NOT NULL,
	"doctor_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"is_hausarzt" boolean DEFAULT false NOT NULL,
	"gueltig_von" date,
	"gueltig_bis" date,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "patient_doctors_unique" UNIQUE("patient_id","doctor_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "doctors_directory" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"lanr" varchar(9),
	"bsnr" varchar(9),
	"vorname" varchar(100),
	"nachname" varchar(100) NOT NULL,
	"fachgebiet" varchar(100),
	"praxis_name" varchar(255),
	"street" varchar(255),
	"postal_code" varchar(10),
	"city" varchar(100),
	"phone" varchar(30),
	"bundesland" varchar(50),
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "doctors_directory_lanr_unique" UNIQUE("lanr")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "hkp_verordnungen" (
	"id" uuid PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"arzt_id" text,
	"verordnungsdatum" date NOT NULL,
	"icd10_codes" text[] DEFAULT '{}' NOT NULL,
	"laufzeit_von" date NOT NULL,
	"laufzeit_bis" date NOT NULL,
	"leistungsart" text NOT NULL,
	"genehmigung_status" "hkp_genehmigung_status" DEFAULT 'ausstehend' NOT NULL,
	"genehmigung_datum" date,
	"notizen" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "icd10_codes" (
	"code" text PRIMARY KEY NOT NULL,
	"description" text NOT NULL,
	"description_en" text,
	"chapter" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "sapv_leistungen" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"sapv_vertrag_id" text,
	"service_date" date NOT NULL,
	"leistungsart" text NOT NULL,
	"duration_minutes" integer DEFAULT 0 NOT NULL,
	"billed_cents" integer,
	"leistungsnachweis_id" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "sapv_vertraege" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"kv_region" text NOT NULL,
	"vertragsnummer" text,
	"valid_from" date NOT NULL,
	"valid_until" date,
	"tagessatz_cents" integer,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sapv_vertraege_tenant_id_kv_region_valid_from_unique" UNIQUE("tenant_id","kv_region","valid_from")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "patient_care_periods" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date,
	"reason_for_interruption" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "patient_kostentraeger" (
	"patient_id" text NOT NULL,
	"kostentraeger_id" text NOT NULL,
	"sgb_type" "sgb_type" NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"valid_from" date NOT NULL,
	"valid_to" date,
	"versicherten_nummer" text,
	"genehmigungsnummer" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "patient_kostentraeger_pk" PRIMARY KEY("patient_id","kostentraeger_id","valid_from")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "patient_assessments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"assessment_type" "patient_assessment_type" NOT NULL,
	"assessment_datum" date DEFAULT 'CURRENT_DATE' NOT NULL,
	"score_total" numeric(5, 2) NOT NULL,
	"scores_detail" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"bewertet_von" text,
	"notizen" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "patient_budget_config" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" text NOT NULL,
	"valid_from" date NOT NULL,
	"valid_until" date,
	"pflegegrad" smallint NOT NULL,
	"sachleistung_monthly_max" numeric(10, 2) DEFAULT '0' NOT NULL,
	"entlastungsbetrag_monthly" numeric(10, 2) DEFAULT '125.00' NOT NULL,
	"verhinderungspflege_annual" numeric(10, 2) DEFAULT '0' NOT NULL,
	"pflegegeld_monthly" numeric(10, 2) DEFAULT '0' NOT NULL,
	"sgb_v_active" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "patient_budget_ledger" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" text NOT NULL,
	"visit_id" uuid,
	"budget_year" smallint NOT NULL,
	"budget_month" smallint NOT NULL,
	"budget_type" text NOT NULL,
	"amount" numeric(10, 2) NOT NULL,
	"description" text,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "pflegegrad_verlauf" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"pflege_grad" "pflege_grad" NOT NULL,
	"gueltig_ab" date NOT NULL,
	"gueltig_bis" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "otp_codes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"phone_number" varchar(20) NOT NULL,
	"tenant_id" uuid NOT NULL,
	"code_hash" varchar(255) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "support_chat_sessions" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"user_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"messages" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "support_documents" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"content" text NOT NULL,
	"embedding" vector(1536) NOT NULL,
	"tenant_scope" text NOT NULL,
	"source_url" text,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "tenant_leistungskomplex_overrides" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"lk_id" text NOT NULL,
	"custom_time_minutes" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tenant_leistungskomplex_overrides_tenant_id_lk_id_unique" UNIQUE("tenant_id","lk_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "pflegedienst_punktwerte" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"bundesland" text NOT NULL,
	"sgb_typ" "sgb_type_lk" NOT NULL,
	"punktwert_cent_x10000" integer NOT NULL,
	"gueltig_ab" date NOT NULL,
	"gueltig_bis" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pflegedienst_punktwerte_tenant_id_bundesland_sgb_typ_gueltig_ab_unique" UNIQUE("tenant_id","bundesland","sgb_typ","gueltig_ab")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "vehicle_logbook" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"vehicle_id" text NOT NULL,
	"user_id" text NOT NULL,
	"tour_id" text,
	"reason" "vehicle_logbook_reason" NOT NULL,
	"status" "vehicle_logbook_status" DEFAULT 'active' NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone,
	"start_mileage" integer,
	"end_mileage" integer,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "vehicle_driver_assignments" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"vehicle_id" text NOT NULL,
	"user_id" text NOT NULL,
	"status" "vehicle_driver_assignment_status" DEFAULT 'active' NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "trips" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"fahrzeug_id" text,
	"fahrer_id" text NOT NULL,
	"datum" date NOT NULL,
	"km_start" integer NOT NULL,
	"km_end" integer NOT NULL,
	"start_ort" text NOT NULL,
	"ziel_ort" text NOT NULL,
	"reisezweck" text NOT NULL,
	"tour_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "patient_entlastungsbetraege" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"pflegevertrag_id" text NOT NULL,
	"budget_month" date NOT NULL,
	"entitlement_cents" integer DEFAULT 12500 NOT NULL,
	"used_cents" integer DEFAULT 0 NOT NULL,
	"approved_provider" boolean DEFAULT false NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "patient_entlastungsbetraege_tenant_id_patient_id_budget_month_unique" UNIQUE("tenant_id","patient_id","budget_month")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "relationship_biography" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"client_id" text NOT NULL,
	"biografie_text" text,
	"bezugsperson_id" text,
	"erstellt_am" date DEFAULT 'CURRENT_DATE' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "vehicles" ALTER COLUMN "type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE IF EXISTS "public"."vehicle_type";--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'vehicle_type') THEN CREATE TYPE "public"."vehicle_type" AS ENUM('pkw', 'e_pkw', 'transporter', 'kleinbus', 'roller', 'other'); END IF; END $$;--> statement-breakpoint
ALTER TABLE "vehicles" ALTER COLUMN "type" SET DATA TYPE "public"."vehicle_type" USING "type"::"public"."vehicle_type";--> statement-breakpoint
ALTER TABLE "visits" ALTER COLUMN "staff_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "roles" "user_role"[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "sub_tenant_id" text;--> statement-breakpoint
ALTER TABLE "patients" ADD COLUMN IF NOT EXISTS "sub_tenant_id" text;--> statement-breakpoint
ALTER TABLE "patients" ADD COLUMN IF NOT EXISTS "salutation" "salutation_type" DEFAULT 'keine_angabe';--> statement-breakpoint
ALTER TABLE "patients" ADD COLUMN IF NOT EXISTS "diagnoses" jsonb;--> statement-breakpoint
ALTER TABLE "patients" ADD COLUMN IF NOT EXISTS "schluessel_nummer" text;--> statement-breakpoint
ALTER TABLE "patients" ADD COLUMN IF NOT EXISTS "sprach_präferenz" text DEFAULT 'de';--> statement-breakpoint
ALTER TABLE "patients" ADD COLUMN IF NOT EXISTS "besuchs_hinweise" text;--> statement-breakpoint
ALTER TABLE "patients" ADD COLUMN IF NOT EXISTS "spoken_languages" text[] DEFAULT '{}';--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "primary_qualification" "primary_qualification_type" DEFAULT 'pflegehilfskraft' NOT NULL;--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "driver_license_class" "driver_license_class_type" DEFAULT 'none' NOT NULL;--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "home_latitude" double precision;--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "home_longitude" double precision;--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "languages" text[] DEFAULT '{}';--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "salutation" text;--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "mobile_phone" varchar(20);--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "emergency_contact" jsonb;--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "tax_id" varchar(20);--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "social_security_number" varchar(30);--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "tax_class" text;--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "religious_affiliation" text;--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "health_insurance" varchar(100);--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "iban" varchar(34);--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "bic" varchar(11);--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "gross_salary_cents" integer;--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "hourly_rate" numeric(10, 4);--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "cost_center" varchar(50);--> statement-breakpoint
ALTER TABLE "leistungskomplexe" ADD COLUMN IF NOT EXISTS "pricing_model" "pricing_model" DEFAULT 'fixed' NOT NULL;--> statement-breakpoint
ALTER TABLE "billing_claims" ADD COLUMN IF NOT EXISTS "sub_tenant_id" text;--> statement-breakpoint
ALTER TABLE "tours" ADD COLUMN IF NOT EXISTS "sub_tenant_id" text;--> statement-breakpoint
ALTER TABLE "tours" ADD COLUMN IF NOT EXISTS "vehicle_id" text;--> statement-breakpoint
ALTER TABLE "shifts" ADD COLUMN IF NOT EXISTS "tour_id" text;--> statement-breakpoint
ALTER TABLE "shifts" ADD COLUMN IF NOT EXISTS "tour_name" text;--> statement-breakpoint
ALTER TABLE "shifts" ADD COLUMN IF NOT EXISTS "patient_count" integer;--> statement-breakpoint
ALTER TABLE "staff_qualifications" ADD COLUMN IF NOT EXISTS "qualification_category" "qualification_category_type" DEFAULT 'berufsabschluss' NOT NULL;--> statement-breakpoint
ALTER TABLE "staff_qualifications" ADD COLUMN IF NOT EXISTS "impf_typ" "impf_typ_type";--> statement-breakpoint
ALTER TABLE "staff_qualifications" ADD COLUMN IF NOT EXISTS "expiry_date" date;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN IF NOT EXISTS "sub_tenant_id" text;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'aki_leistungen_tenant_id_tenants_id_fk') THEN ALTER TABLE "aki_leistungen" ADD CONSTRAINT "aki_leistungen_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'aki_leistungen_patient_id_patients_id_fk') THEN ALTER TABLE "aki_leistungen" ADD CONSTRAINT "aki_leistungen_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE restrict ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'aki_leistungen_aki_vertrag_id_aki_vertraege_id_fk') THEN ALTER TABLE "aki_leistungen" ADD CONSTRAINT "aki_leistungen_aki_vertrag_id_aki_vertraege_id_fk" FOREIGN KEY ("aki_vertrag_id") REFERENCES "public"."aki_vertraege"("id") ON DELETE restrict ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'aki_leistungen_leistungsnachweis_id_leistungsnachweise_id_fk') THEN ALTER TABLE "aki_leistungen" ADD CONSTRAINT "aki_leistungen_leistungsnachweis_id_leistungsnachweise_id_fk" FOREIGN KEY ("leistungsnachweis_id") REFERENCES "public"."leistungsnachweise"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'aki_vertraege_tenant_id_tenants_id_fk') THEN ALTER TABLE "aki_vertraege" ADD CONSTRAINT "aki_vertraege_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'care_interruptions_patient_id_patients_id_fk') THEN ALTER TABLE "care_interruptions" ADD CONSTRAINT "care_interruptions_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'care_interruptions_care_period_id_patient_care_periods_id_fk') THEN ALTER TABLE "care_interruptions" ADD CONSTRAINT "care_interruptions_care_period_id_patient_care_periods_id_fk" FOREIGN KEY ("care_period_id") REFERENCES "public"."patient_care_periods"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'care_interruptions_tenant_id_tenants_id_fk') THEN ALTER TABLE "care_interruptions" ADD CONSTRAINT "care_interruptions_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'care_transitions_tenant_id_tenants_id_fk') THEN ALTER TABLE "care_transitions" ADD CONSTRAINT "care_transitions_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'care_transitions_client_id_patients_id_fk') THEN ALTER TABLE "care_transitions" ADD CONSTRAINT "care_transitions_client_id_patients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'dementia_assessments_tenant_id_tenants_id_fk') THEN ALTER TABLE "dementia_assessments" ADD CONSTRAINT "dementia_assessments_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'dementia_assessments_client_id_patients_id_fk') THEN ALTER TABLE "dementia_assessments" ADD CONSTRAINT "dementia_assessments_client_id_patients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'dementia_assessments_assessor_id_staff_id_fk') THEN ALTER TABLE "dementia_assessments" ADD CONSTRAINT "dementia_assessments_assessor_id_staff_id_fk" FOREIGN KEY ("assessor_id") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'doctors_tenant_id_tenants_id_fk') THEN ALTER TABLE "doctors" ADD CONSTRAINT "doctors_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'patient_doctors_patient_id_patients_id_fk') THEN ALTER TABLE "patient_doctors" ADD CONSTRAINT "patient_doctors_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'patient_doctors_doctor_id_doctors_id_fk') THEN ALTER TABLE "patient_doctors" ADD CONSTRAINT "patient_doctors_doctor_id_doctors_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctors"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'patient_doctors_tenant_id_tenants_id_fk') THEN ALTER TABLE "patient_doctors" ADD CONSTRAINT "patient_doctors_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hkp_verordnungen_tenant_id_tenants_id_fk') THEN ALTER TABLE "hkp_verordnungen" ADD CONSTRAINT "hkp_verordnungen_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hkp_verordnungen_patient_id_patients_id_fk') THEN ALTER TABLE "hkp_verordnungen" ADD CONSTRAINT "hkp_verordnungen_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'sapv_leistungen_tenant_id_tenants_id_fk') THEN ALTER TABLE "sapv_leistungen" ADD CONSTRAINT "sapv_leistungen_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'sapv_leistungen_patient_id_patients_id_fk') THEN ALTER TABLE "sapv_leistungen" ADD CONSTRAINT "sapv_leistungen_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE restrict ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'sapv_leistungen_sapv_vertrag_id_sapv_vertraege_id_fk') THEN ALTER TABLE "sapv_leistungen" ADD CONSTRAINT "sapv_leistungen_sapv_vertrag_id_sapv_vertraege_id_fk" FOREIGN KEY ("sapv_vertrag_id") REFERENCES "public"."sapv_vertraege"("id") ON DELETE restrict ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'sapv_leistungen_leistungsnachweis_id_leistungsnachweise_id_fk') THEN ALTER TABLE "sapv_leistungen" ADD CONSTRAINT "sapv_leistungen_leistungsnachweis_id_leistungsnachweise_id_fk" FOREIGN KEY ("leistungsnachweis_id") REFERENCES "public"."leistungsnachweise"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'sapv_vertraege_tenant_id_tenants_id_fk') THEN ALTER TABLE "sapv_vertraege" ADD CONSTRAINT "sapv_vertraege_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'patient_care_periods_tenant_id_tenants_id_fk') THEN ALTER TABLE "patient_care_periods" ADD CONSTRAINT "patient_care_periods_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'patient_care_periods_patient_id_patients_id_fk') THEN ALTER TABLE "patient_care_periods" ADD CONSTRAINT "patient_care_periods_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'patient_kostentraeger_patient_id_patients_id_fk') THEN ALTER TABLE "patient_kostentraeger" ADD CONSTRAINT "patient_kostentraeger_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'patient_kostentraeger_kostentraeger_id_kostentraeger_id_fk') THEN ALTER TABLE "patient_kostentraeger" ADD CONSTRAINT "patient_kostentraeger_kostentraeger_id_kostentraeger_id_fk" FOREIGN KEY ("kostentraeger_id") REFERENCES "public"."kostentraeger"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'patient_assessments_tenant_id_tenants_id_fk') THEN ALTER TABLE "patient_assessments" ADD CONSTRAINT "patient_assessments_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'patient_assessments_patient_id_patients_id_fk') THEN ALTER TABLE "patient_assessments" ADD CONSTRAINT "patient_assessments_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'patient_assessments_bewertet_von_staff_id_fk') THEN ALTER TABLE "patient_assessments" ADD CONSTRAINT "patient_assessments_bewertet_von_staff_id_fk" FOREIGN KEY ("bewertet_von") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'patient_budget_config_patient_id_patients_id_fk') THEN ALTER TABLE "patient_budget_config" ADD CONSTRAINT "patient_budget_config_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'patient_budget_ledger_patient_id_patients_id_fk') THEN ALTER TABLE "patient_budget_ledger" ADD CONSTRAINT "patient_budget_ledger_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE no action ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'pflegegrad_verlauf_patient_id_patients_id_fk') THEN ALTER TABLE "pflegegrad_verlauf" ADD CONSTRAINT "pflegegrad_verlauf_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'pflegegrad_verlauf_tenant_id_tenants_id_fk') THEN ALTER TABLE "pflegegrad_verlauf" ADD CONSTRAINT "pflegegrad_verlauf_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'otp_codes_tenant_id_tenants_id_fk') THEN ALTER TABLE "otp_codes" ADD CONSTRAINT "otp_codes_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'support_chat_sessions_user_id_users_id_fk') THEN ALTER TABLE "support_chat_sessions" ADD CONSTRAINT "support_chat_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'support_chat_sessions_tenant_id_tenants_id_fk') THEN ALTER TABLE "support_chat_sessions" ADD CONSTRAINT "support_chat_sessions_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tenant_leistungskomplex_overrides_tenant_id_tenants_id_fk') THEN ALTER TABLE "tenant_leistungskomplex_overrides" ADD CONSTRAINT "tenant_leistungskomplex_overrides_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tenant_leistungskomplex_overrides_lk_id_leistungskomplexe_id_fk') THEN ALTER TABLE "tenant_leistungskomplex_overrides" ADD CONSTRAINT "tenant_leistungskomplex_overrides_lk_id_leistungskomplexe_id_fk" FOREIGN KEY ("lk_id") REFERENCES "public"."leistungskomplexe"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'pflegedienst_punktwerte_tenant_id_tenants_id_fk') THEN ALTER TABLE "pflegedienst_punktwerte" ADD CONSTRAINT "pflegedienst_punktwerte_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'vehicle_logbook_tenant_id_tenants_id_fk') THEN ALTER TABLE "vehicle_logbook" ADD CONSTRAINT "vehicle_logbook_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'vehicle_logbook_tour_id_tours_id_fk') THEN ALTER TABLE "vehicle_logbook" ADD CONSTRAINT "vehicle_logbook_tour_id_tours_id_fk" FOREIGN KEY ("tour_id") REFERENCES "public"."tours"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'vehicle_driver_assignments_tenant_id_tenants_id_fk') THEN ALTER TABLE "vehicle_driver_assignments" ADD CONSTRAINT "vehicle_driver_assignments_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'trips_tenant_id_tenants_id_fk') THEN ALTER TABLE "trips" ADD CONSTRAINT "trips_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'trips_fahrzeug_id_vehicles_id_fk') THEN ALTER TABLE "trips" ADD CONSTRAINT "trips_fahrzeug_id_vehicles_id_fk" FOREIGN KEY ("fahrzeug_id") REFERENCES "public"."vehicles"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'trips_fahrer_id_users_id_fk') THEN ALTER TABLE "trips" ADD CONSTRAINT "trips_fahrer_id_users_id_fk" FOREIGN KEY ("fahrer_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'trips_tour_id_tours_id_fk') THEN ALTER TABLE "trips" ADD CONSTRAINT "trips_tour_id_tours_id_fk" FOREIGN KEY ("tour_id") REFERENCES "public"."tours"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'patient_entlastungsbetraege_tenant_id_tenants_id_fk') THEN ALTER TABLE "patient_entlastungsbetraege" ADD CONSTRAINT "patient_entlastungsbetraege_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'patient_entlastungsbetraege_patient_id_patients_id_fk') THEN ALTER TABLE "patient_entlastungsbetraege" ADD CONSTRAINT "patient_entlastungsbetraege_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE restrict ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'patient_entlastungsbetraege_pflegevertrag_id_pflegevertraege_id_fk') THEN ALTER TABLE "patient_entlastungsbetraege" ADD CONSTRAINT "patient_entlastungsbetraege_pflegevertrag_id_pflegevertraege_id_fk" FOREIGN KEY ("pflegevertrag_id") REFERENCES "public"."pflegevertraege"("id") ON DELETE restrict ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'relationship_biography_tenant_id_tenants_id_fk') THEN ALTER TABLE "relationship_biography" ADD CONSTRAINT "relationship_biography_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'relationship_biography_client_id_patients_id_fk') THEN ALTER TABLE "relationship_biography" ADD CONSTRAINT "relationship_biography_client_id_patients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'relationship_biography_bezugsperson_id_staff_id_fk') THEN ALTER TABLE "relationship_biography" ADD CONSTRAINT "relationship_biography_bezugsperson_id_staff_id_fk" FOREIGN KEY ("bezugsperson_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_patient_budget_config_patient" ON "patient_budget_config" USING btree ("patient_id","valid_from");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_budget_ledger_patient_month" ON "patient_budget_ledger" USING btree ("patient_id","budget_year","budget_month");--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_sub_tenant_id_sub_tenants_id_fk') THEN ALTER TABLE "users" ADD CONSTRAINT "users_sub_tenant_id_sub_tenants_id_fk" FOREIGN KEY ("sub_tenant_id") REFERENCES "public"."sub_tenants"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'patients_sub_tenant_id_sub_tenants_id_fk') THEN ALTER TABLE "patients" ADD CONSTRAINT "patients_sub_tenant_id_sub_tenants_id_fk" FOREIGN KEY ("sub_tenant_id") REFERENCES "public"."sub_tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'billing_claims_sub_tenant_id_sub_tenants_id_fk') THEN ALTER TABLE "billing_claims" ADD CONSTRAINT "billing_claims_sub_tenant_id_sub_tenants_id_fk" FOREIGN KEY ("sub_tenant_id") REFERENCES "public"."sub_tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tours_sub_tenant_id_sub_tenants_id_fk') THEN ALTER TABLE "tours" ADD CONSTRAINT "tours_sub_tenant_id_sub_tenants_id_fk" FOREIGN KEY ("sub_tenant_id") REFERENCES "public"."sub_tenants"("id") ON DELETE cascade ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tours_vehicle_id_vehicles_id_fk') THEN ALTER TABLE "tours" ADD CONSTRAINT "tours_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'shifts_tour_id_tours_id_fk') THEN ALTER TABLE "shifts" ADD CONSTRAINT "shifts_tour_id_tours_id_fk" FOREIGN KEY ("tour_id") REFERENCES "public"."tours"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'vehicles_sub_tenant_id_sub_tenants_id_fk') THEN ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_sub_tenant_id_sub_tenants_id_fk" FOREIGN KEY ("sub_tenant_id") REFERENCES "public"."sub_tenants"("id") ON DELETE set null ON UPDATE no action; END IF; END $$;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "einsaetze_lp_name_idx" ON "einsaetze" USING btree ("leistungsplanung_id","name");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "einsatz_leistungen_einsatz_ul_idx" ON "einsatz_leistungen" USING btree ("einsatz_id","unverplante_leistung_id");
