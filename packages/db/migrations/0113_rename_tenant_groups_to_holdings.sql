-- GRAAAAAA-9118: Rename tenant_groups → holdings
-- IDEMPOTENT (GRAAAAAA-10917/GRAAAAAA-11771): guards prevent partial-apply failures
-- Rename table, foreign key columns, membership table, default roles, and PG local variable

-- 1. Rename user_group_memberships → user_holding_memberships
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables WHERE table_name = 'user_group_memberships'
  ) THEN
    ALTER TABLE user_group_memberships RENAME TO user_holding_memberships;
  END IF;
END $$;

-- 2. Rename group_id → holding_id on user_holding_memberships
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_holding_memberships' AND column_name = 'group_id'
  ) THEN
    ALTER TABLE user_holding_memberships RENAME COLUMN group_id TO holding_id;
  END IF;
END $$;

-- 3. Update default role values: group_viewer → holding_viewer
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_holding_memberships' AND column_name = 'roles'
  ) THEN
    UPDATE user_holding_memberships
      SET roles = array_replace(roles, 'group_viewer', 'holding_viewer')
      WHERE 'group_viewer' = ANY(roles);
  END IF;
END $$;

-- 4. Rename group_id → holding_id on tenants
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'tenants' AND column_name = 'group_id'
  ) THEN
    ALTER TABLE tenants RENAME COLUMN group_id TO holding_id;
  END IF;
END $$;

-- 5. Rename group_id → holding_id on invoices
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'group_id'
  ) THEN
    ALTER TABLE invoices RENAME COLUMN group_id TO holding_id;
  END IF;
END $$;

-- 6. Drop FK constraints referencing tenant_groups before renaming the table
-- Drop both Drizzle-generated names (used on existing DBs) and PostgreSQL auto-generated names
-- (used on fresh DBs where migrations 0038/0039 create unnamed REFERENCES constraints)
ALTER TABLE user_holding_memberships DROP CONSTRAINT IF EXISTS user_group_memberships_group_id_tenant_groups_id_fk;
ALTER TABLE user_holding_memberships DROP CONSTRAINT IF EXISTS ugm_group_id_fk;
ALTER TABLE tenants DROP CONSTRAINT IF EXISTS tenants_group_id_tenant_groups_id_fk;
ALTER TABLE tenants DROP CONSTRAINT IF EXISTS tenants_group_id_fkey;
ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_group_id_tenant_groups_id_fk;
ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_group_id_fkey;

-- 7. Rename tenant_groups → holdings (guard: holdings may already exist from REPAIR_SQL on fresh DB)
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenant_groups') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'holdings') THEN
      ALTER TABLE tenant_groups RENAME TO holdings;
    ELSE
      -- holdings already exists (e.g. created by REPAIR_SQL before migrations ran on a fresh DB);
      -- drop the now-redundant tenant_groups (it is empty on a fresh DB).
      -- CASCADE handles any remaining FK constraints not caught by step 6.
      DROP TABLE tenant_groups CASCADE;
    END IF;
  END IF;
END $$;

-- 8. Recreate FK constraints with new names (skip if already exist)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'user_holding_memberships_holding_id_holdings_id_fk'
  ) THEN
    ALTER TABLE user_holding_memberships
      ADD CONSTRAINT user_holding_memberships_holding_id_holdings_id_fk
      FOREIGN KEY (holding_id) REFERENCES holdings(id) ON DELETE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'tenants_holding_id_holdings_id_fk'
  ) THEN
    ALTER TABLE tenants
      ADD CONSTRAINT tenants_holding_id_holdings_id_fk
      FOREIGN KEY (holding_id) REFERENCES holdings(id) ON DELETE SET NULL;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'invoices_holding_id_holdings_id_fk'
  ) THEN
    ALTER TABLE invoices
      ADD CONSTRAINT invoices_holding_id_holdings_id_fk
      FOREIGN KEY (holding_id) REFERENCES holdings(id) ON DELETE SET NULL;
  END IF;
END $$;