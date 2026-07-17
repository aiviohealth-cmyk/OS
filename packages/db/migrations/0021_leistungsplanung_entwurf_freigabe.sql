-- Leistungsplanung: Entwurf/Freigabe-Status, KVA-Auto-Generierung, Pflegebudgets (GRAAAAAA-730)
-- Adds: leistungsplanungen, leistungsplanung_positionen
-- Depends on: 0000_initial (tenants, users), 0001_stammdaten (patients, leistungskomplexe),
--             0013_kv_pflegevertrag_module (unit_type, frequency enums)

-- ── Enums ────────────────────────────────────────────────────────────────────

DO $$ BEGIN
CREATE TYPE "public"."leistungsplanung_status" AS ENUM(
  'entwurf',
  'freigegeben',
  'in_abrechnung'
);
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

-- ── leistungsplanungen ───────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "leistungsplanungen" (
  "id"                        text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id"                 text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "patient_id"                text NOT NULL REFERENCES "patients"("id") ON DELETE RESTRICT,
  "created_by_user_id"        text REFERENCES "users"("id") ON DELETE SET NULL,
  "freigegeben_by_user_id"    text REFERENCES "users"("id") ON DELETE SET NULL,
  "parent_planung_id"         text REFERENCES "leistungsplanungen"("id") ON DELETE SET NULL,
  "version"                   integer NOT NULL DEFAULT 1,
  "status"                    "leistungsplanung_status" NOT NULL DEFAULT 'entwurf',
  "valid_from"                date NOT NULL,
  "valid_to"                  date,
  "notes"                     text,
  "freigegeben_at"            timestamp with time zone,
  "deleted_at"                timestamp with time zone,
  "created_at"                timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"                timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_leistungsplanungen_tenant_patient"
  ON "leistungsplanungen"("tenant_id", "patient_id")
  WHERE "deleted_at" IS NULL;
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_leistungsplanungen_tenant_status"
  ON "leistungsplanungen"("tenant_id", "status")
  WHERE "deleted_at" IS NULL;
--> statement-breakpoint

ALTER TABLE "leistungsplanungen" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_leistungsplanungen_select" ON "leistungsplanungen"
  FOR SELECT USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_leistungsplanungen_insert" ON "leistungsplanungen"
  FOR INSERT WITH CHECK (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_leistungsplanungen_update" ON "leistungsplanungen"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_leistungsplanungen_delete" ON "leistungsplanungen"
  FOR DELETE USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

-- ── leistungsplanung_positionen ──────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "leistungsplanung_positionen" (
  "id"                    text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id"             text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "leistungsplanung_id"   text NOT NULL REFERENCES "leistungsplanungen"("id") ON DELETE CASCADE,
  "leistungskomplex_id"   text REFERENCES "leistungskomplexe"("id") ON DELETE RESTRICT,
  "description"           text NOT NULL,
  "unit"                  "unit_type" NOT NULL DEFAULT 'einsatz',
  "frequency"             "frequency" NOT NULL DEFAULT 'weekly',
  "units_per_period"      integer NOT NULL DEFAULT 1,
  "price_cents"           integer NOT NULL DEFAULT 0,
  "position"              integer NOT NULL DEFAULT 0,
  "created_at"            timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"            timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_lp_positionen_planung"
  ON "leistungsplanung_positionen"("leistungsplanung_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_lp_positionen_tenant"
  ON "leistungsplanung_positionen"("tenant_id");
--> statement-breakpoint

ALTER TABLE "leistungsplanung_positionen" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_lp_positionen_select" ON "leistungsplanung_positionen"
  FOR SELECT USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_lp_positionen_insert" ON "leistungsplanung_positionen"
  FOR INSERT WITH CHECK (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_lp_positionen_update" ON "leistungsplanung_positionen"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint

DO $$ BEGIN
CREATE POLICY "rls_lp_positionen_delete" ON "leistungsplanung_positionen"
  FOR DELETE USING (
    "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text)
  );
EXCEPTION WHEN others THEN null;
END $$;