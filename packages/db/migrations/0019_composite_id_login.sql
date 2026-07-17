-- Migration: Composite-ID Login
-- Adds sequential tenant_number and employee_number for ID-based login.
-- Format: {tenant_number}:{employee_number}

ALTER TABLE "tenants" ADD COLUMN IF NOT EXISTS "tenant_number" serial;
--> statement-breakpoint
DO $$ BEGIN
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_tenant_number_unique" UNIQUE("tenant_number");
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "employee_number" integer;
--> statement-breakpoint
DO $$ BEGIN
ALTER TABLE "users" ADD CONSTRAINT "users_employee_tenant_unique" UNIQUE("tenant_id", "employee_number");
EXCEPTION WHEN others THEN null;
END $$;
--> statement-breakpoint
WITH ranked AS (
  SELECT id, tenant_id,
    ROW_NUMBER() OVER (PARTITION BY tenant_id ORDER BY created_at) AS rn
  FROM users
  WHERE employee_number IS NULL
)
UPDATE users
SET employee_number = ranked.rn::integer
FROM ranked
WHERE users.id = ranked.id;
--> statement-breakpoint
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
--> statement-breakpoint
DROP TRIGGER IF EXISTS trg_assign_employee_number ON users;
--> statement-breakpoint
CREATE TRIGGER trg_assign_employee_number
BEFORE INSERT ON users
FOR EACH ROW EXECUTE FUNCTION assign_employee_number();
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "email" DROP NOT NULL;
--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT IF EXISTS "users_email_unique";
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS IF NOT EXISTS "users_email_unique_idx" ON "users"("email") WHERE email IS NOT NULL;
