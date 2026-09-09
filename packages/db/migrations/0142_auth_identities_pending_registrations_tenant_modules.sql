-- Migration 0142: auth_identities + pending_registrations + tenant_modules
-- Purpose: OAuth identity management and tenant module activation tracking

-- Table: auth_identities (links OAuth identities to SaaS users)
CREATE TABLE IF NOT EXISTS auth_identities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  provider_subject TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT auth_identities_provider_subject_unique UNIQUE (provider, provider_subject)
);

-- Index for email lookups
CREATE INDEX IF NOT EXISTS auth_identities_email_idx ON auth_identities(email);

-- Table: pending_registrations (TTL-based onboarding storage)
CREATE TABLE IF NOT EXISTS pending_registrations (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_subject TEXT NOT NULL,
  first_name TEXT,
  last_name TEXT,
  module_link TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for cleanup queries
CREATE INDEX IF NOT EXISTS pending_registrations_expires_at_idx ON pending_registrations(expires_at);

-- Table: tenant_modules (module activation tracking)
CREATE TABLE IF NOT EXISTS tenant_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  module_key TEXT NOT NULL,
  activated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  activated_by TEXT NOT NULL REFERENCES users(id),
  expires_at TIMESTAMPTZ
);

-- Index for tenant module lookups
CREATE INDEX IF NOT EXISTS tenant_modules_tenant_module_idx ON tenant_modules(tenant_id, module_key);
