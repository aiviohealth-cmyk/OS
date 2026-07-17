-- KV & Pflegevertrag Modul (GRAAAAAA-342) — migration 0013
-- Adds: estimates, estimate_items, pflegevertraege, pflegevertrag_leistungen,
--       leistungsnachweise, leistungsnachweis_items, document_signatures
-- Depends on: 0000_initial (tenants, users), 0001_stammdaten (patients, staff, leistungskomplexe)
-- Note: frequency enum already defined in 0001_stammdaten.sql

-- ── Enums ────────────────────────────────────────────────────────────────────

DO $$ BEGIN
CREATE TYPE "public"."leistungsart" AS ENUM(
  'privatleistung',
  'sgb_xi_grundpflege',
  'sgb_xi_behandlungspflege',
  'sgb_xi_hauswirtschaft'
);
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE TYPE "public"."unit_type" AS ENUM('stunde', 'einsatz', 'monat', 'einheit');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE TYPE "public"."estimate_status" AS ENUM('draft', 'sent', 'accepted', 'rejected', 'expired');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE TYPE "public"."pflegevertrag_status" AS ENUM('draft', 'active', 'suspended', 'terminated');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE TYPE "public"."leistungsnachweis_status" AS ENUM('pending', 'signed', 'billed');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE TYPE "public"."signature_document_type" AS ENUM(
  'estimate',
  'pflegevertrag',
  'leistungsnachweis'
);
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE TYPE "public"."signer_role" AS ENUM('patient', 'guardian', 'staff', 'supervisor');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

-- ── estimates ────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "estimates" (
  "id"                   text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id"            text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "patient_id"           text NOT NULL REFERENCES "patients"("id") ON DELETE RESTRICT,
  "created_by_user_id"   text REFERENCES "users"("id") ON DELETE SET NULL,
  "estimate_number"      varchar(50) NOT NULL,
  "leistungsart"         "leistungsart" NOT NULL,
  "valid_from"           date NOT NULL,
  "valid_to"             date NOT NULL,
  "status"               "estimate_status" NOT NULL DEFAULT 'draft',
  "total_cents"          integer NOT NULL DEFAULT 0,
  "notes"                text,
  "deleted_at"           timestamp with time zone,
  "created_at"           timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"           timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE("tenant_id", "estimate_number")
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_estimates_tenant_patient" ON "estimates"("tenant_id", "patient_id") WHERE "deleted_at" IS NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_estimates_tenant_status" ON "estimates"("tenant_id", "status") WHERE "deleted_at" IS NULL;
--> statement-breakpoint

ALTER TABLE "estimates" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_estimates_select" ON "estimates"
  FOR SELECT USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_estimates_insert" ON "estimates"
  FOR INSERT WITH CHECK (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_estimates_update" ON "estimates"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_estimates_delete" ON "estimates"
  FOR DELETE USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

-- ── estimate_items ───────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "estimate_items" (
  "id"                    text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id"             text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "estimate_id"           text NOT NULL REFERENCES "estimates"("id") ON DELETE CASCADE,
  "leistungskomplex_id"   text REFERENCES "leistungskomplexe"("id") ON DELETE RESTRICT,
  "description"           text NOT NULL,
  "unit"                  "unit_type" NOT NULL DEFAULT 'einsatz',
  "price_cents"           integer NOT NULL DEFAULT 0,
  "frequency"             "frequency" NOT NULL DEFAULT 'weekly',
  "units_per_period"      integer NOT NULL DEFAULT 1,
  "position"              integer NOT NULL DEFAULT 0,
  "created_at"            timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"            timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_estimate_items_estimate" ON "estimate_items"("estimate_id");
--> statement-breakpoint

ALTER TABLE "estimate_items" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_estimate_items_select" ON "estimate_items"
  FOR SELECT USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_estimate_items_insert" ON "estimate_items"
  FOR INSERT WITH CHECK (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_estimate_items_update" ON "estimate_items"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_estimate_items_delete" ON "estimate_items"
  FOR DELETE USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

-- ── pflegevertraege ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "pflegevertraege" (
  "id"                    text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id"             text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "patient_id"            text NOT NULL REFERENCES "patients"("id") ON DELETE RESTRICT,
  "estimate_id"           text REFERENCES "estimates"("id") ON DELETE RESTRICT,
  "contract_number"       varchar(50) NOT NULL,
  "leistungsart"          "leistungsart" NOT NULL,
  "status"                "pflegevertrag_status" NOT NULL DEFAULT 'draft',
  "valid_from"            date NOT NULL,
  "valid_to"              date,
  "care_goals"            text,
  "special_requirements"  text,
  "payment_terms"         text,
  "signed_by_patient_at"  timestamp with time zone,
  "signed_by_staff_at"    timestamp with time zone,
  "deleted_at"            timestamp with time zone,
  "created_at"            timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"            timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE("tenant_id", "contract_number")
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_pflegevertraege_tenant_patient" ON "pflegevertraege"("tenant_id", "patient_id") WHERE "deleted_at" IS NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_pflegevertraege_tenant_status" ON "pflegevertraege"("tenant_id", "status") WHERE "deleted_at" IS NULL;
--> statement-breakpoint

ALTER TABLE "pflegevertraege" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_pflegevertraege_select" ON "pflegevertraege"
  FOR SELECT USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_pflegevertraege_insert" ON "pflegevertraege"
  FOR INSERT WITH CHECK (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_pflegevertraege_update" ON "pflegevertraege"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_pflegevertraege_delete" ON "pflegevertraege"
  FOR DELETE USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

-- ── pflegevertrag_leistungen ─────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "pflegevertrag_leistungen" (
  "id"                      text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id"               text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "pflegevertrag_id"        text NOT NULL REFERENCES "pflegevertraege"("id") ON DELETE CASCADE,
  "estimate_item_id"        text REFERENCES "estimate_items"("id") ON DELETE SET NULL,
  "leistungskomplex_id"     text REFERENCES "leistungskomplexe"("id") ON DELETE RESTRICT,
  "description"             text NOT NULL,
  "unit"                    "unit_type" NOT NULL DEFAULT 'einsatz',
  "frequency"               "frequency" NOT NULL DEFAULT 'weekly',
  "units_per_period"        integer NOT NULL DEFAULT 1,
  "price_cents"             integer NOT NULL DEFAULT 0,
  "created_at"              timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"              timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_pflegevertrag_leistungen_vertrag" ON "pflegevertrag_leistungen"("pflegevertrag_id");
--> statement-breakpoint

ALTER TABLE "pflegevertrag_leistungen" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_pflegevertrag_leistungen_select" ON "pflegevertrag_leistungen"
  FOR SELECT USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_pflegevertrag_leistungen_insert" ON "pflegevertrag_leistungen"
  FOR INSERT WITH CHECK (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_pflegevertrag_leistungen_update" ON "pflegevertrag_leistungen"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_pflegevertrag_leistungen_delete" ON "pflegevertrag_leistungen"
  FOR DELETE USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

-- ── leistungsnachweise ───────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "leistungsnachweise" (
  "id"                        text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id"                 text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "pflegevertrag_id"          text NOT NULL REFERENCES "pflegevertraege"("id") ON DELETE RESTRICT,
  "patient_id"                text NOT NULL REFERENCES "patients"("id") ON DELETE RESTRICT,
  -- visit_id: intentionally no FK — visits table lives in tours module (no hard dep)
  "visit_id"                  text,
  "staff_id"                  text NOT NULL REFERENCES "staff"("id") ON DELETE RESTRICT,
  "service_date"              date NOT NULL,
  "status"                    "leistungsnachweis_status" NOT NULL DEFAULT 'pending',
  -- set when status transitions to 'billed' (links to billing.service_records)
  "billing_service_record_id" text,
  "deleted_at"                timestamp with time zone,
  "created_at"                timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"                timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_leistungsnachweise_tenant_patient" ON "leistungsnachweise"("tenant_id", "patient_id") WHERE "deleted_at" IS NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_leistungsnachweise_tenant_date" ON "leistungsnachweise"("tenant_id", "service_date") WHERE "deleted_at" IS NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_leistungsnachweise_pflegevertrag" ON "leistungsnachweise"("pflegevertrag_id") WHERE "deleted_at" IS NULL;
--> statement-breakpoint

ALTER TABLE "leistungsnachweise" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_leistungsnachweise_select" ON "leistungsnachweise"
  FOR SELECT USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_leistungsnachweise_insert" ON "leistungsnachweise"
  FOR INSERT WITH CHECK (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_leistungsnachweise_update" ON "leistungsnachweise"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_leistungsnachweise_delete" ON "leistungsnachweise"
  FOR DELETE USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

-- ── leistungsnachweis_items ──────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "leistungsnachweis_items" (
  "id"                        text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id"                 text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "leistungsnachweis_id"      text NOT NULL REFERENCES "leistungsnachweise"("id") ON DELETE CASCADE,
  "pflegevertrag_leistung_id" text REFERENCES "pflegevertrag_leistungen"("id") ON DELETE SET NULL,
  "leistungskomplex_id"       text REFERENCES "leistungskomplexe"("id") ON DELETE RESTRICT,
  "description"               text NOT NULL,
  "quantity"                  integer NOT NULL DEFAULT 1,
  "performed_at"              timestamp with time zone NOT NULL,
  "created_at"                timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"                timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_leistungsnachweis_items_ln" ON "leistungsnachweis_items"("leistungsnachweis_id");
--> statement-breakpoint

ALTER TABLE "leistungsnachweis_items" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_leistungsnachweis_items_select" ON "leistungsnachweis_items"
  FOR SELECT USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_leistungsnachweis_items_insert" ON "leistungsnachweis_items"
  FOR INSERT WITH CHECK (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_leistungsnachweis_items_update" ON "leistungsnachweis_items"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_leistungsnachweis_items_delete" ON "leistungsnachweis_items"
  FOR DELETE USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

-- ── document_signatures ──────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "document_signatures" (
  "id"                  text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id"           text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "document_type"       "signature_document_type" NOT NULL,
  -- Polymorphic: references estimate/pflegevertrag/leistungsnachweis id by document_type
  "document_id"         text NOT NULL,
  "signer_name"         text NOT NULL,
  "signer_role"         "signer_role" NOT NULL,
  "signer_user_id"      text REFERENCES "users"("id") ON DELETE SET NULL,
  -- base64-encoded PNG from HTML5 canvas
  "signature_data"      text NOT NULL,
  "signed_at"           timestamp with time zone NOT NULL DEFAULT now(),
  "ip_address"          varchar(45),
  "created_at"          timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_document_signatures_document" ON "document_signatures"("document_type", "document_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_document_signatures_tenant" ON "document_signatures"("tenant_id");
--> statement-breakpoint

ALTER TABLE "document_signatures" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_document_signatures_select" ON "document_signatures"
  FOR SELECT USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_document_signatures_insert" ON "document_signatures"
  FOR INSERT WITH CHECK (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;