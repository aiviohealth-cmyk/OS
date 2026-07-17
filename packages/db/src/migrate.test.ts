import { describe, it, expect, beforeAll, afterAll } from "vitest";
import postgres from "postgres";
import { runMigrations } from "../src/migrate.js";

/**
 * GRAAAAAA-10917 / GRAAAAAA-11775: Migration Idempotency Tests
 *
 * Unit-level tests: individual idempotent SQL pattern verification.
 *
 * Integration test (GRAAAAAA-11775): full migration pass 2x on a fresh DB.
 * Second pass must complete with 0 errors.
 *
 * Simulates Production P0 Incident (2026-07-09) where migration 0113
 * (rename tenant_groups→holdings) caused CrashLoopBackOff.
 */

const TEST_DB_NAME = "aivio_migration_idempotency_test";
const BASE_DB = process.env["DATABASE_URL"] ?? "";

function buildTestDbUrl(): string {
  const u = new URL(BASE_DB);
  u.pathname = `/${TEST_DB_NAME}`;
  return u.toString();
}

async function withBasePg<T>(fn: (pg: ReturnType<typeof postgres>) => Promise<T>): Promise<T> {
  const pg = postgres(BASE_DB, { max: 1 });
  try {
    return await fn(pg);
  } finally {
    await pg.end();
  }
}

async function withTestPg<T>(
  testUrl: string,
  fn: (pg: ReturnType<typeof postgres>) => Promise<T>
): Promise<T> {
  const pg = postgres(testUrl, { max: 1 });
  try {
    return await fn(pg);
  } finally {
    await pg.end();
  }
}

describe("Migration Idempotency — Full Suite (GRAAAAAA-11775)", () => {
  let testUrl: string;

  beforeAll(async () => {
    if (!BASE_DB) throw new Error("DATABASE_URL not set");
    testUrl = buildTestDbUrl();
    await withBasePg(async (pg) => {
      try {
        await pg.unsafe(`CREATE DATABASE "${TEST_DB_NAME}"`);
      } catch {
        await pg.unsafe(`DROP DATABASE IF EXISTS "${TEST_DB_NAME}"`);
        await pg.unsafe(`CREATE DATABASE "${TEST_DB_NAME}"`);
      }
    });
  }, 30000);

  afterAll(async () => {
    await withBasePg(async (pg) => {
      await pg.unsafe(`DROP DATABASE IF EXISTS "${TEST_DB_NAME}"`);
    });
  }, 10000);

  it("should run all migrations twice: second pass must complete without error", async () => {
    await expect(runMigrations(testUrl)).resolves.toBeUndefined();

    await expect(runMigrations(testUrl)).resolves.toBeUndefined();
  }, 120000);

  it("should create all required tables after first migration pass", async () => {
    await withTestPg(testUrl, async (pg) => {
      const result = await pg.unsafe(
        "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name NOT LIKE 'pg_%' AND table_name NOT LIKE '__drizzle_%' AND table_name NOT LIKE 'drizzle_%'"
      );
      const tables: string[] = result.map((r: any) => r.table_name);
      expect(tables.length).toBeGreaterThanOrEqual(80);
      expect(tables).toContain("patients");
      expect(tables).toContain("staff");
      expect(tables).toContain("tours");
      expect(tables).toContain("billing_claims");
      expect(tables).toContain("holdings");
      expect(tables).toContain("user_holding_memberships");
    });
  }, 30000);
});

describe("Migration Resilience — Unit Patterns (GRAAAAAA-10917)", () => {
  const pg = postgres(BASE_DB, { max: 1 });

  afterAll(async () => {
    await pg.end();
  });

  it("should verify idempotent SQL patterns are correctly implemented", async () => {
    await pg.unsafe("CREATE TABLE IF NOT EXISTS test_idempotent_create (id INT PRIMARY KEY)");
    await pg.unsafe("CREATE TABLE IF NOT EXISTS test_idempotent_create (id INT PRIMARY KEY)");
    await pg.unsafe("DROP TABLE IF EXISTS test_idempotent_create");

    await pg.unsafe("CREATE TABLE test_idempotent_add (id INT PRIMARY KEY)");
    await pg.unsafe("ALTER TABLE test_idempotent_add ADD COLUMN IF NOT EXISTS data TEXT");
    await pg.unsafe("ALTER TABLE test_idempotent_add ADD COLUMN IF NOT EXISTS data TEXT");
    await pg.unsafe("DROP TABLE IF EXISTS test_idempotent_add");

    await pg.unsafe("CREATE TABLE test_idempotent_drop (id INT CHECK (id > 0))");
    await pg.unsafe(
      "ALTER TABLE test_idempotent_drop DROP CONSTRAINT IF EXISTS test_idempotent_drop_check"
    );
    await pg.unsafe(
      "ALTER TABLE test_idempotent_drop DROP CONSTRAINT IF EXISTS test_idempotent_drop_check"
    );
    await pg.unsafe("DROP TABLE IF EXISTS test_idempotent_drop");

    expect(true).toBe(true);
  });

  it("should verify RENAME TABLE idempotency pattern", async () => {
    await pg.unsafe("CREATE TABLE test_rename_source (id INT PRIMARY KEY)");

    await pg.unsafe(`
      DO $$ BEGIN
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'test_rename_source')
        THEN
          ALTER TABLE test_rename_source RENAME TO test_rename_target;
        END IF;
      END $$
    `);

    const afterFirst = await pg.unsafe(
      "SELECT COUNT(*) AS count FROM information_schema.tables WHERE table_name = 'test_rename_target'"
    );
    expect(Number.parseInt(afterFirst[0]?.count)).toBe(1);

    await pg.unsafe(`
      DO $$ BEGIN
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'test_rename_source')
        THEN
          ALTER TABLE test_rename_source RENAME TO test_rename_target;
        END IF;
      END $$
    `);

    const afterSecond = await pg.unsafe(
      "SELECT COUNT(*) AS count FROM information_schema.tables WHERE table_name = 'test_rename_target'"
    );
    expect(Number.parseInt(afterSecond[0]?.count)).toBe(1);

    await pg.unsafe("DROP TABLE IF EXISTS test_rename_target");
  });

  it("should verify RENAME COLUMN idempotency pattern", async () => {
    await pg.unsafe("CREATE TABLE test_rename_col (id INT PRIMARY KEY, old_name TEXT)");

    await pg.unsafe(`
      DO $$ BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'test_rename_col' AND column_name = 'old_name'
        ) THEN
          ALTER TABLE test_rename_col RENAME COLUMN old_name TO new_name;
        END IF;
      END $$
    `);

    const afterFirst = await pg.unsafe(
      "SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_name = 'test_rename_col' AND column_name = 'new_name'"
    );
    expect(Number.parseInt(afterFirst[0]?.count)).toBe(1);

    await pg.unsafe(`
      DO $$ BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'test_rename_col' AND column_name = 'old_name'
        ) THEN
          ALTER TABLE test_rename_col RENAME COLUMN old_name TO new_name;
        END IF;
      END $$
    `);

    const afterSecond = await pg.unsafe(
      "SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_name = 'test_rename_col' AND column_name = 'new_name'"
    );
    expect(Number.parseInt(afterSecond[0]?.count)).toBe(1);

    await pg.unsafe("DROP TABLE IF EXISTS test_rename_col");
  });

  it("should verify simulated partial-apply scenario", async () => {
    await pg.unsafe("CREATE TABLE tenant_groups_test (id INT PRIMARY KEY)");

    await pg.unsafe(`
      DO $$ BEGIN
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenant_groups_test')
        THEN
          ALTER TABLE tenant_groups_test RENAME TO holdings_test;
        END IF;
      END $$
    `);

    const renamed = await pg.unsafe(
      "SELECT COUNT(*) AS count FROM information_schema.tables WHERE table_name = 'holdings_test'"
    );
    expect(Number.parseInt(renamed[0]?.count)).toBe(1);

    await pg.unsafe(`
      DO $$ BEGIN
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenant_groups_test')
        THEN
          ALTER TABLE tenant_groups_test RENAME TO holdings_test;
        END IF;
      END $$
    `);

    const stillExists = await pg.unsafe(
      "SELECT COUNT(*) AS count FROM information_schema.tables WHERE table_name = 'holdings_test'"
    );
    expect(Number.parseInt(stillExists[0]?.count)).toBe(1);

    await pg.unsafe("DROP TABLE IF EXISTS holdings_test");
  });

  it("should verify advisory lock mechanism", async () => {
    const ADVISORY_LOCK_ID = 16384;

    const result1 = await pg.unsafe(`SELECT pg_try_advisory_lock(${ADVISORY_LOCK_ID})`);
    expect(result1[0]?.pg_try_advisory_lock).toBe(true);

    const result2 = await pg.unsafe(`SELECT pg_try_advisory_lock(${ADVISORY_LOCK_ID})`);
    expect(result2[0]?.pg_try_advisory_lock).toBe(false);

    await pg.unsafe(`SELECT pg_advisory_unlock(${ADVISORY_LOCK_ID})`);
  });
});
