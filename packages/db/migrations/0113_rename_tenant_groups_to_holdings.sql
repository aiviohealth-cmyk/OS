-- GRAAAAAA-9118: Rename tenant_groups → holdings
-- Rename table, foreign key columns, membership table, default roles, and PG local variable

-- 1. Rename user_group_memberships → user_holding_memberships
ALTER TABLE IF EXISTS user_group_memberships RENAME TO user_holding_memberships;

-- 2. Rename group_id → holding_id on user_holding_memberships
ALTER TABLE user_holding_memberships RENAME COLUMN group_id TO holding_id;

-- 3. Update default role values: group_viewer → holding_viewer
UPDATE user_holding_memberships
  SET roles = array_replace(roles, 'group_viewer', 'holding_viewer')
  WHERE 'group_viewer' = ANY(roles);

-- 4. Rename group_id → holding_id on tenants
ALTER TABLE tenants RENAME COLUMN group_id TO holding_id;

-- 5. Rename group_id → holding_id on invoices
ALTER TABLE invoices RENAME COLUMN group_id TO holding_id;

-- 6. Drop FK constraints referencing tenant_groups before renaming the table
ALTER TABLE user_holding_memberships DROP CONSTRAINT IF EXISTS user_group_memberships_group_id_tenant_groups_id_fk;
ALTER TABLE tenants DROP CONSTRAINT IF EXISTS tenants_group_id_tenant_groups_id_fk;
ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_group_id_tenant_groups_id_fk;

-- 7. Rename tenant_groups → holdings
ALTER TABLE IF EXISTS tenant_groups RENAME TO holdings;

-- 8. Recreate FK constraints with new names
ALTER TABLE user_holding_memberships
  ADD CONSTRAINT user_holding_memberships_holding_id_holdings_id_fk
  FOREIGN KEY (holding_id) REFERENCES holdings(id) ON DELETE CASCADE;

ALTER TABLE tenants
  ADD CONSTRAINT tenants_holding_id_holdings_id_fk
  FOREIGN KEY (holding_id) REFERENCES holdings(id) ON DELETE SET NULL;

ALTER TABLE invoices
  ADD CONSTRAINT invoices_holding_id_holdings_id_fk
  FOREIGN KEY (holding_id) REFERENCES holdings(id) ON DELETE SET NULL;