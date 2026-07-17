-- Dienstplanung Modul (GRAAAAAA-556) — migration 0014
-- Adds: shifts, shift_templates, availability, qualification_constraints
-- Depends on: 0000_initial (tenants, users), 0001_stammdaten (staff)

-- ── Enums ────────────────────────────────────────────────────────────────────

DO $$ BEGIN
CREATE TYPE "public"."shift_type" AS ENUM(
  'morning',
  'afternoon',
  'evening',
  'night',
  'on_call',
  'custom'
);
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE TYPE "public"."shift_status" AS ENUM(
  'draft',
  'published',
  'confirmed',
  'cancelled'
);
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE TYPE "public"."availability_type" AS ENUM(
  'available',
  'unavailable',
  'vacation',
  'sick',
  'training',
  'requested_off'
);
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

-- ── shifts ───────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "shifts" (
  "id"           text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id"    text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "staff_id"     text NOT NULL REFERENCES "staff"("id") ON DELETE RESTRICT,
  "template_id"  text,
  "shift_date"   date NOT NULL,
  "shift_type"   "shift_type" NOT NULL,
  "start_time"   time NOT NULL,
  "end_time"     time NOT NULL,
  "status"       "shift_status" NOT NULL DEFAULT 'draft',
  "notes"        text,
  "deleted_at"   timestamp with time zone,
  "created_at"   timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"   timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_shifts_tenant_date" ON "shifts"("tenant_id", "shift_date") WHERE "deleted_at" IS NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_shifts_tenant_staff" ON "shifts"("tenant_id", "staff_id") WHERE "deleted_at" IS NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_shifts_tenant_status" ON "shifts"("tenant_id", "status") WHERE "deleted_at" IS NULL;
--> statement-breakpoint

ALTER TABLE "shifts" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_shifts_select" ON "shifts"
  FOR SELECT USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_shifts_insert" ON "shifts"
  FOR INSERT WITH CHECK (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_shifts_update" ON "shifts"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_shifts_delete" ON "shifts"
  FOR DELETE USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

-- ── shift_templates ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "shift_templates" (
  "id"                      text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id"               text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "name"                    varchar(100) NOT NULL,
  "shift_type"              "shift_type" NOT NULL,
  "start_time"              time NOT NULL,
  "end_time"                time NOT NULL,
  "required_qualifications" text[] NOT NULL DEFAULT '{}',
  "is_active"               boolean NOT NULL DEFAULT true,
  "created_at"              timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"              timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_shift_templates_tenant" ON "shift_templates"("tenant_id") WHERE "is_active" = true;
--> statement-breakpoint

ALTER TABLE "shift_templates" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_shift_templates_select" ON "shift_templates"
  FOR SELECT USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_shift_templates_insert" ON "shift_templates"
  FOR INSERT WITH CHECK (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_shift_templates_update" ON "shift_templates"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_shift_templates_delete" ON "shift_templates"
  FOR DELETE USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

-- ── availability ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "availability" (
  "id"                text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id"         text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "staff_id"          text NOT NULL REFERENCES "staff"("id") ON DELETE CASCADE,
  "availability_date" date NOT NULL,
  "availability_type" "availability_type" NOT NULL,
  "start_time"        time,
  "end_time"          time,
  "note"              text,
  "created_at"        timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"        timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_availability_tenant_staff_date" ON "availability"("tenant_id", "staff_id", "availability_date");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_availability_tenant_date" ON "availability"("tenant_id", "availability_date");
--> statement-breakpoint

ALTER TABLE "availability" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_availability_select" ON "availability"
  FOR SELECT USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_availability_insert" ON "availability"
  FOR INSERT WITH CHECK (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_availability_update" ON "availability"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_availability_delete" ON "availability"
  FOR DELETE USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

-- ── qualification_constraints ─────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "qualification_constraints" (
  "id"                       text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id"                text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "shift_type"               "shift_type" NOT NULL,
  "required_qualification"   varchar(100) NOT NULL,
  "min_count"                integer NOT NULL DEFAULT 1,
  "max_count"                integer,
  "created_at"               timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"               timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_qualification_constraints_tenant_shift_type" ON "qualification_constraints"("tenant_id", "shift_type");
--> statement-breakpoint

ALTER TABLE "qualification_constraints" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_qualification_constraints_select" ON "qualification_constraints"
  FOR SELECT USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_qualification_constraints_insert" ON "qualification_constraints"
  FOR INSERT WITH CHECK (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_qualification_constraints_update" ON "qualification_constraints"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_qualification_constraints_delete" ON "qualification_constraints"
  FOR DELETE USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;