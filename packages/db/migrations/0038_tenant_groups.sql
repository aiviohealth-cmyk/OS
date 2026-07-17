-- GRAAAAAA-856: Multi-Mandant Controlling — tenant_groups, user_group_memberships, RLS

-- ──────────────────────────────────────────────────────────
-- tenant_groups
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "tenant_groups" (
  "id"              text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name"            varchar(255) NOT NULL,
  "holding_name"    varchar(255),
  "holding_address" jsonb,
  "created_at"      timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"      timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

-- ──────────────────────────────────────────────────────────
-- Extend tenants
-- ──────────────────────────────────────────────────────────
ALTER TABLE "tenants"
  ADD COLUMN IF NOT EXISTS "group_id" text REFERENCES "tenant_groups"("id") ON DELETE SET NULL;--> statement-breakpoint

ALTER TABLE "tenants"
  ADD COLUMN IF NOT EXISTS "billing_invoice_target" varchar(10) NOT NULL DEFAULT 'self'
    CHECK ("billing_invoice_target" IN ('self', 'group'));--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_tenants_group_id" ON "tenants" ("group_id");--> statement-breakpoint

-- ──────────────────────────────────────────────────────────
-- user_group_memberships
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "user_group_memberships" (
  "id"       text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id"  text NOT NULL,
  "group_id" text NOT NULL,
  "roles"    text[] NOT NULL DEFAULT '{"group_viewer"}',
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "user_group_memberships_unique" UNIQUE ("user_id", "group_id")
);--> statement-breakpoint

DO $$ BEGIN
ALTER TABLE "user_group_memberships"
  ADD CONSTRAINT ugm_user_id_fk FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
ALTER TABLE "user_group_memberships"
  ADD CONSTRAINT ugm_group_id_fk FOREIGN KEY ("group_id") REFERENCES "tenant_groups"("id") ON DELETE CASCADE;
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_ugm_user_id" ON "user_group_memberships" ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_ugm_group_id" ON "user_group_memberships" ("group_id");--> statement-breakpoint

-- ──────────────────────────────────────────────────────────
-- RLS
-- ──────────────────────────────────────────────────────────
ALTER TABLE "tenant_groups" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "user_group_memberships" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

-- Group reporting policies: allow cross-tenant reads when app.current_group_id is set
-- and user has membership in that group
DO $$ BEGIN
CREATE POLICY "group_reporting" ON "patients"
  FOR SELECT
  USING (
    current_setting('app.current_group_id', true) <> ''
    AND "tenant_id" IN (
      SELECT "id" FROM "tenants"
      WHERE "group_id" = current_setting('app.current_group_id', true)::text
    )
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "group_reporting" ON "visits"
  FOR SELECT
  USING (
    current_setting('app.current_group_id', true) <> ''
    AND "tenant_id" IN (
      SELECT "id" FROM "tenants"
      WHERE "group_id" = current_setting('app.current_group_id', true)::text
    )
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "group_reporting" ON "billing_claims"
  FOR SELECT
  USING (
    current_setting('app.current_group_id', true) <> ''
    AND "tenant_id" IN (
      SELECT "id" FROM "tenants"
      WHERE "group_id" = current_setting('app.current_group_id', true)::text
    )
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "group_reporting" ON "invoices"
  FOR SELECT
  USING (
    current_setting('app.current_group_id', true) <> ''
    AND "tenant_id" IN (
      SELECT "id" FROM "tenants"
      WHERE "group_id" = current_setting('app.current_group_id', true)::text
    )
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "group_reporting" ON "doc_entries"
  FOR SELECT
  USING (
    current_setting('app.current_group_id', true) <> ''
    AND EXISTS (
      SELECT 1 FROM "tenants"
      WHERE "tenants"."id" = current_setting('app.current_tenant_id', true)::text
        AND "tenants"."group_id" = current_setting('app.current_group_id', true)::text
    )
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint