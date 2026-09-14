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

---

## Icon Usage — Lucide Only (Brand-Regel GRAAAAAA-3651)

Icons in `apps/web/src/components/**` and `apps/web/src/app/**` must use
[lucide-react](https://lucide.dev/) components, not raw `<svg>` tags (e.g. copy-pasted
Heroicons paths). This keeps icon rendering (stroke width, sizing, a11y attributes)
consistent across the app.

**Exceptions:**
- Icon-primitive implementations that legitimately render `<svg>` to define an icon
  (e.g. the lucide-compat shim) live under `apps/web/src/components/icons/` and are
  exempt.
- One-off cases (brand logos, illustrations — not icons) can be marked with a comment
  directly above the `<svg>` tag: `{/* svg-lint-allow: <reason> */}`.

### CI enforcement

The `lint-and-typecheck` CI job runs `node scripts/check-no-inline-svg.mjs --pr` on every
pull request. Like the migration idempotency check above, it only flags **newly added**
`<svg>` lines in the PR diff — pre-existing inline SVGs are grandfathered (see
`node scripts/check-no-inline-svg.mjs --all` for a repo-wide audit, informational only).

---

## VRT Baseline Maintenance

Visual Regression Tests (VRT) compare screenshots against stored baselines. When the board approves a staging stand, the baselines must be updated immediately — before any other feature PRs are merged.

### What is a "Board-approved Staging Stand"?

One of the following:

1. **Board comment:** The Board user posts an explicit approval comment on the active staging issue (e.g. "Sieht gut aus, freigegeben" or "approved"). This is the primary trigger.
2. **CEO creates issue:** CEO creates a Paperclip issue titled "VRT-Baselines aktualisieren" assigned to FrontendEngineer. This happens when the board approval comes through a channel where the trigger must be made explicit.

### Update process (FrontendEngineer executes — CTO merges immediately)

```bash
# Trigger the GitHub Actions workflow (preferred — creates PR automatically)
./scripts/update-vrt-baselines.sh

# Or target a single spec:
./scripts/update-vrt-baselines.sh login.spec.ts
```

The script dispatches the `update-vrt-baselines.yml` workflow, which:
- Runs playwright against `https://staging.orai.care` (the approved stand)
- Overwrites the snapshot files in `apps/web/tests/visual/snapshots/`
- Opens a PR to `develop` automatically

**FrontendEngineer** opens the PR and sets it to `in_review` with CTO as assignee.  
**CTO** merges this PR immediately — highest priority, no CI wait required beyond green.

### Timing is critical

The VRT update PR must land on `develop` **before** any subsequent feature PR is merged. After the VRT commit, all open branches are outdated and must rebase — this is intentional (Rebase-Gate). Skipping the VRT update causes false-positive failures on the next CI run.

### Why this matters

Stale baselines accumulate drift. After several board approvals without baseline updates, VRT diffs stop being meaningful signals. The PR template checkbox enforces this discipline per-merge.

See also: `.github/workflows/update-vrt-baselines.yml` for full workflow definition.
