# Contributing to Aivio Platform

## Database Migrations

### Why idempotency matters

A migration that fails mid-way (e.g. a network blip during a `CREATE TABLE`) will be retried
by the migration runner on the next deploy. If the first statements in the migration already
landed before the failure, re-running them without guards causes errors like:

```
ERROR: type "my_enum" already exists
ERROR: relation "my_table" already exists
```

This was the root cause of the **2026-06-08 production CrashLoop** (GRAAAAAA-4886).

### The rule: every DDL statement must be idempotent

Every DDL statement in a migration file must be safe to run more than once. Use the patterns
below. The CI gate (`check-migration-idempotency.mjs`) enforces this on every PR — it scans
newly added migration files and blocks the merge if any unsafe pattern is found.

---

### Safe patterns reference

#### CREATE TYPE

PostgreSQL does not support `IF NOT EXISTS` for `CREATE TYPE`. Use a `DO $$` block instead:

```sql
-- CORRECT
DO $$ BEGIN
  CREATE TYPE my_status AS ENUM ('active', 'inactive', 'pending');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- WRONG — fails on re-run
CREATE TYPE my_status AS ENUM ('active', 'inactive', 'pending');
```

#### ALTER TYPE … ADD VALUE

PostgreSQL 12+ supports `IF NOT EXISTS` here:

```sql
-- CORRECT
ALTER TYPE my_status ADD VALUE IF NOT EXISTS 'archived';

-- WRONG
ALTER TYPE my_status ADD VALUE 'archived';
```

#### CREATE TABLE

```sql
-- CORRECT
CREATE TABLE IF NOT EXISTS my_table (
  id        text PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL
);

-- WRONG
CREATE TABLE my_table (…);
```

#### CREATE INDEX / CREATE UNIQUE INDEX

```sql
-- CORRECT
CREATE INDEX IF NOT EXISTS idx_my_table_tenant ON my_table (tenant_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_my_table_name ON my_table (name);

-- WRONG
CREATE INDEX idx_my_table_tenant ON my_table (tenant_id);
```

#### ALTER TABLE ADD COLUMN

`ADD COLUMN IF NOT EXISTS` is always safe and is already the idiomatic Drizzle pattern:

```sql
ALTER TABLE my_table ADD COLUMN IF NOT EXISTS new_col text;
```

#### ADD CONSTRAINT (FOREIGN KEY, UNIQUE, CHECK)

Wrap in a `DO $$` block:

```sql
DO $$ BEGIN
  ALTER TABLE my_table
    ADD CONSTRAINT my_table_tenant_fkey
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;
```

#### CREATE FUNCTION / PROCEDURE

```sql
-- CORRECT
CREATE OR REPLACE FUNCTION my_fn() RETURNS void AS $$ … $$ LANGUAGE plpgsql;

-- WRONG
CREATE FUNCTION my_fn() …;
```

#### CREATE VIEW

```sql
-- CORRECT
CREATE OR REPLACE VIEW my_view AS SELECT …;

-- WRONG
CREATE VIEW my_view AS SELECT …;
```

---

### Using the template

Copy `packages/db/migrations/MIGRATION_TEMPLATE.sql` when writing a new migration. It
contains ready-to-use snippets for all the patterns above.

### Existing migrations (legacy)

Migrations 0000–0104 were written before this standard and contain non-idempotent patterns.
They are managed by the Drizzle migration journal (`__drizzle_migrations` table), which
records each migration by hash and prevents re-runs. They are **not** required to be
retrofitted.

If you must re-apply a legacy migration outside of the normal Drizzle flow, add explicit
repair SQL to `packages/db/src/migrate.ts` in the `REPAIR_SQL` array (see existing examples
in that file).

### CI enforcement

The `lint-and-typecheck` CI job runs `node scripts/check-migration-idempotency.mjs --pr`
on every pull request. It compares against the PR base branch and checks only **newly added**
migration files. Existing files are not re-checked.

To audit the full migration history locally:

```bash
node scripts/check-migration-idempotency.mjs --all
```

This reports violations as warnings without failing (for informational use only).
