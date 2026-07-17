-- RBAC: Multi-role support with user_role[] array
-- Migration: 0061_user_roles_multiselect.sql
-- Parent: GRAAAAAA-1861

-- 1. Add new role 'pflegehilfe' to enum
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'pflegehilfe';

-- 2. Add roles array column (allows multiple roles per user)
ALTER TABLE users ADD COLUMN IF NOT EXISTS roles user_role[] NOT NULL DEFAULT ARRAY[]::user_role[];

-- 3. Migrate existing role values to roles array
UPDATE users SET roles = ARRAY[role] WHERE roles IS NULL OR roles = ARRAY[]::user_role[];

-- 4. Add index on roles array for faster lookups
CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_users_roles ON users USING GIN (roles);
