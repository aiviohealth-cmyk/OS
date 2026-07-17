-- Nutzerverwaltung: employee_documents, staff_qualifications, users.settings
-- A: employee_documents table (versioned staff documents with full metadata)
-- B: staff_qualifications table (certification & qualification tracking)
-- C: users.settings JSONB column

-- Migration A: employee_documents
DO $$ BEGIN
CREATE TYPE "public"."employee_document_type" AS ENUM('arbeitsvertrag', 'lohnabrechnung', 'zeugnis', 'zertifikat', 'sonstiges');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "employee_documents" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" text NOT NULL,
  "staff_id" text NOT NULL,
  "document_type" "employee_document_type" NOT NULL,
  "file_name" varchar(255) NOT NULL,
  "storage_key" text NOT NULL,
  "mime_type" varchar(127) NOT NULL,
  "size_bytes" integer NOT NULL,
  "version_number" integer NOT NULL DEFAULT 1,
  "uploaded_by_user_id" text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "superseded_at" timestamp with time zone
);--> statement-breakpoint

DO $$ BEGIN
ALTER TABLE "employee_documents" ADD CONSTRAINT employee_documents_tenant_id_fk FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
ALTER TABLE "employee_documents" ADD CONSTRAINT employee_documents_staff_id_fk FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE cascade;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
ALTER TABLE "employee_documents" ADD CONSTRAINT employee_documents_user_id_fk FOREIGN KEY ("uploaded_by_user_id") REFERENCES "users"("id") ON DELETE set null;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "employee_documents_tenant_staff_idx" ON "employee_documents" ("tenant_id", "staff_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "employee_documents_active_idx" ON "employee_documents" ("tenant_id", "staff_id", "superseded_at") WHERE superseded_at IS NULL;--> statement-breakpoint

ALTER TABLE "employee_documents" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "employee_documents_tenant_isolation"
  ON "employee_documents"
  USING ("tenant_id" = current_setting('app.current_tenant_id', true));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

-- Migration B: staff_qualifications
CREATE TABLE IF NOT EXISTS "staff_qualifications" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" text NOT NULL,
  "staff_id" text NOT NULL,
  "qualification_name" text NOT NULL,
  "issued_at" date,
  "expires_at" date,
  "certificate_storage_key" text,
  "notes" text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

DO $$ BEGIN
ALTER TABLE "staff_qualifications" ADD CONSTRAINT staff_qualifications_tenant_id_fk FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
ALTER TABLE "staff_qualifications" ADD CONSTRAINT staff_qualifications_staff_id_fk FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE cascade;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "staff_qualifications_tenant_staff_idx" ON "staff_qualifications" ("tenant_id", "staff_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "staff_qualifications_expires_idx" ON "staff_qualifications" ("tenant_id", "expires_at") WHERE expires_at IS NOT NULL;--> statement-breakpoint

ALTER TABLE "staff_qualifications" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "staff_qualifications_tenant_isolation"
  ON "staff_qualifications"
  USING ("tenant_id" = current_setting('app.current_tenant_id', true));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

-- Migration C: users.settings JSONB
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "settings" jsonb NOT NULL DEFAULT '{}';--> statement-breakpoint