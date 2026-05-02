-- Onboarding 2.0 Phase 1+2 — migration 0027
-- tenant_type enum, pending companies, demo provisioning, TTL archival

-- ───────────────────────────────────────────────────────────────────────────────
-- ENUMs
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TYPE "tenant_type" AS ENUM (
  'pending',
  'demo',
  'trial',
  'production'
);
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- Alter tenants: add type + demo TTL columns
-- ───────────────────────────────────────────────────────────────────────────────

ALTER TABLE "tenants"
  ADD COLUMN "type" tenant_type NOT NULL DEFAULT 'production';
--> statement-breakpoint

ALTER TABLE "tenants"
  ADD COLUMN "demo_expires_at" TIMESTAMPTZ;
--> statement-breakpoint

ALTER TABLE "tenants"
  ADD COLUMN "archived_at" TIMESTAMPTZ;
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- onboarding_sessions
-- Stores Stage-1 "pending company" records before a real tenant is created.
-- Not tenant-scoped — created before any tenant exists.
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TABLE "onboarding_sessions" (
  "id"          TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  "token_jti"   TEXT NOT NULL UNIQUE,
  "name"        VARCHAR(255) NOT NULL,
  "address"     TEXT NOT NULL,
  "phone"       VARCHAR(50),
  "place_id"    TEXT,
  "email"       VARCHAR(255) NOT NULL,
  "status"      TEXT NOT NULL DEFAULT 'pending',
  "tenant_id"   TEXT REFERENCES tenants(id) ON DELETE SET NULL,
  "expires_at"  TIMESTAMPTZ NOT NULL,
  "created_at"  TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at"  TIMESTAMPTZ NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX "onboarding_sessions_token_jti"
  ON "onboarding_sessions" ("token_jti");
--> statement-breakpoint

CREATE INDEX "onboarding_sessions_status"
  ON "onboarding_sessions" ("status");
--> statement-breakpoint

CREATE INDEX "tenants_type"
  ON "tenants" ("type");
--> statement-breakpoint

CREATE INDEX "tenants_demo_expires"
  ON "tenants" ("demo_expires_at")
  WHERE "demo_expires_at" IS NOT NULL;
