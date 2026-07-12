-- Idempotent ENUM creation
DO $$ BEGIN
  CREATE TYPE "public"."kostentraeger_type" AS ENUM('pflegekasse', 'krankenversicherung', 'sozialhilfe', 'privat');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."patient_status" AS ENUM('active', 'inactive', 'deceased');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."employment_type" AS ENUM('vollzeit', 'teilzeit', 'minijob', 'freelance');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."staff_status" AS ENUM('active', 'inactive', 'on_leave');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."sgb_type" AS ENUM('XI', 'V', 'privat');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."contract_status" AS ENUM('active', 'suspended', 'terminated');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."frequency" AS ENUM('daily', 'weekly', 'as_needed');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."sgb_type_lk" AS ENUM('XI', 'V');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint

-- Idempotent ALTER TABLE ADD COLUMN for patients
DO $$ BEGIN
  ALTER TABLE "patients" ADD COLUMN "gender" varchar(10);
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "patients" ADD COLUMN "pflege_grad_since" date;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "patients" ADD COLUMN "kostentraeger_id" text NOT NULL;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "patients" ADD COLUMN "phone" varchar(20);
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "patients" ADD COLUMN "email" varchar(255);
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "patients" ADD COLUMN "emergency_contact" jsonb;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "patients" ADD COLUMN "status" "patient_status" NOT NULL DEFAULT 'active';
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "patients" ADD COLUMN "deleted_at" timestamp with time zone;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "patients" ADD COLUMN "consent_given_at" timestamp with time zone;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "patients" ADD COLUMN "consent_document_url" text;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;--> statement-breakpoint

-- Idempotent ALTER TYPE ADD VALUE (pg0 to pflege_grad enum)
DO $$ BEGIN
  ALTER TYPE "public"."pflege_grad" ADD VALUE 'pg0';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint

-- Idempotent TABLE creation
CREATE TABLE IF NOT EXISTS "kostentraeger" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" text NOT NULL,
	"name" varchar(255) NOT NULL,
	"ik_nummer" varchar(9),
	"type" "kostentraeger_type" NOT NULL,
	"address" jsonb,
	"contact" jsonb,
	"active" boolean NOT NULL DEFAULT true,
	"created_at" timestamp with time zone NOT NULL DEFAULT now(),
	"updated_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "staff" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" text NOT NULL,
	"user_id" text,
	"first_name" varchar(100) NOT NULL,
	"last_name" varchar(100) NOT NULL,
	"date_of_birth" date,
	"gender" varchar(10),
	"phone" varchar(20),
	"email" varchar(255),
	"street" varchar(255),
	"house_number" varchar(20),
	"postal_code" varchar(10),
	"city" varchar(100),
	"qualifications" text[] DEFAULT '{}',
	"employment_type" "employment_type" NOT NULL DEFAULT 'teilzeit',
	"weekly_hours" numeric(4, 1),
	"start_date" date,
	"end_date" date,
	"availability" jsonb,
	"status" "staff_status" NOT NULL DEFAULT 'active',
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL DEFAULT now(),
	"updated_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "leistungskomplexe" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bundesland" varchar(50) NOT NULL,
	"lk_number" varchar(10) NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"sgb_type_lk" "sgb_type_lk" NOT NULL,
	"base_price_cents" integer NOT NULL,
	"time_minutes" integer NOT NULL,
	"valid_from" date NOT NULL,
	"valid_until" date,
	"created_at" timestamp with time zone NOT NULL DEFAULT now(),
	"updated_at" timestamp with time zone NOT NULL DEFAULT now(),
	CONSTRAINT "leistungskomplexe_bundesland_lk_number_valid_from_unique" UNIQUE("bundesland", "lk_number", "valid_from")
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "contracts" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"kostentraeger_id" text NOT NULL,
	"contract_number" varchar(50) NOT NULL,
	"sgb_type" "sgb_type" NOT NULL,
	"bundesland" varchar(50) NOT NULL DEFAULT 'NRW',
	"start_date" date NOT NULL,
	"end_date" date,
	"status" "contract_status" NOT NULL DEFAULT 'active',
	"document_url" text,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL DEFAULT now(),
	"updated_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "contract_leistungen" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" text NOT NULL,
	"contract_id" text NOT NULL,
	"leistungskomplex_id" text NOT NULL,
	"frequency" "frequency" NOT NULL,
	"units_per_week" integer,
	"price_cents" integer,
	"valid_from" date NOT NULL,
	"valid_until" date,
	"created_at" timestamp with time zone NOT NULL DEFAULT now(),
	"updated_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "audit_events" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" text NOT NULL,
	"entity_type" varchar(50) NOT NULL,
	"entity_id" text NOT NULL,
	"changed_by_user_id" text,
	"changed_by_agent_id" text,
	"action" varchar(20) NOT NULL,
	"old_values" jsonb,
	"new_values" jsonb,
	"created_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

-- Idempotent FOREIGN KEY constraints
DO $$ BEGIN
  ALTER TABLE "patients" ADD CONSTRAINT "patients_kostentraeger_id_kostentraeger_id_fk" FOREIGN KEY ("kostentraeger_id") REFERENCES "public"."kostentraeger"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "kostentraeger" ADD CONSTRAINT "kostentraeger_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "staff" ADD CONSTRAINT "staff_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "staff" ADD CONSTRAINT "staff_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "contracts" ADD CONSTRAINT "contracts_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "contracts" ADD CONSTRAINT "contracts_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "contracts" ADD CONSTRAINT "contracts_kostentraeger_id_kostentraeger_id_fk" FOREIGN KEY ("kostentraeger_id") REFERENCES "public"."kostentraeger"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "contract_leistungen" ADD CONSTRAINT "contract_leistungen_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "contract_leistungen" ADD CONSTRAINT "contract_leistungen_contract_id_contracts_id_fk" FOREIGN KEY ("contract_id") REFERENCES "public"."contracts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "contract_leistungen" ADD CONSTRAINT "contract_leistungen_leistungskomplex_id_leistungskomplexe_id_fk" FOREIGN KEY ("leistungskomplex_id") REFERENCES "public"."leistungskomplexe"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_changed_by_user_id_users_id_fk" FOREIGN KEY ("changed_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint

-- Idempotent INDEX creation
CREATE INDEX IF NOT EXISTS "idx_kostentraeger_tenant" ON "kostentraeger"("tenant_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_kostentraeger_active" ON "kostentraeger"("active");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_patients_tenant_status" ON "patients"("tenant_id", "status") WHERE "deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_patients_kostentraeger" ON "patients"("kostentraeger_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_staff_tenant" ON "staff"("tenant_id") WHERE "deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_staff_status" ON "staff"("status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_contracts_patient" ON "contracts"("patient_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_contracts_kostentraeger" ON "contracts"("kostentraeger_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_contracts_tenant_status" ON "contracts"("tenant_id", "status") WHERE "deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_contract_leistungen_contract" ON "contract_leistungen"("contract_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_leistungskomplexe_bundesland" ON "leistungskomplexe"("bundesland");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_audit_events_entity" ON "audit_events"("tenant_id", "entity_type", "entity_id");--> statement-breakpoint