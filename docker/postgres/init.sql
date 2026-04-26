CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pg_trgm;
-- Multi-tenancy: tenant_id on all tables enforced via RLS
-- Drizzle migrations handle table creation
