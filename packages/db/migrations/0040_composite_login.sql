-- Migration: Composite-ID Login (GRAAAAAA-1057)
-- Adds tenant_number and employee_number for composite-ID login: {tenant_number}:{employee_number}

-- 1. tenant_number: global SERIAL, immutable after assignment
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS tenant_number SERIAL;
ALTER TABLE tenants DROP CONSTRAINT IF EXISTS tenants_tenant_number_unique;
ALTER TABLE tenants ADD CONSTRAINT tenants_tenant_number_unique UNIQUE (tenant_number);

-- 2. employee_number: per-tenant sequential integer
ALTER TABLE users ADD COLUMN IF NOT EXISTS employee_number INTEGER;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_employee_tenant_unique;
ALTER TABLE users ADD CONSTRAINT users_employee_tenant_unique UNIQUE (tenant_id, employee_number);

-- 3. Backfill employee_number for all existing users (ordered by created_at)
WITH ranked AS (
  SELECT id, tenant_id,
    ROW_NUMBER() OVER (PARTITION BY tenant_id ORDER BY created_at) AS rn
  FROM users
  WHERE employee_number IS NULL
)
UPDATE users
SET employee_number = ranked.rn
FROM ranked
WHERE users.id = ranked.id;

-- 4. Trigger: auto-assign next employee_number per tenant on insert
CREATE OR REPLACE FUNCTION assign_employee_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.employee_number IS NULL THEN
    SELECT COALESCE(MAX(employee_number), 0) + 1
    INTO NEW.employee_number
    FROM users
    WHERE tenant_id = NEW.tenant_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_assign_employee_number ON users;
CREATE TRIGGER trg_assign_employee_number
BEFORE INSERT ON users
FOR EACH ROW EXECUTE FUNCTION assign_employee_number();

-- 5. Make email nullable for non-admin employee accounts
ALTER TABLE users ALTER COLUMN email DROP NOT NULL;
-- Replace UNIQUE constraint with partial index to allow multiple NULLs
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_email_unique;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_email_key;
CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users (email) WHERE email IS NOT NULL;
