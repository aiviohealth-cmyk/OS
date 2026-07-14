import { createTenantDb, db, eq, subTenants, tenants, type TenantId } from "@orai/db";
import { build } from "../../../app.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";

let app: FastifyInstance;
let TEST_TENANT_ID: string;
let ADMIN_TOKEN: string;
let subTenantIdA: string;
let subTenantIdB: string;
let subTenantIdC: string;

beforeAll(async () => {
  const tenant = await db
    .insert(tenants)
    .values({
      name: "Test Mandant DeleteAPI",
      slug: `test-mandant-delete-api-${Date.now()}`,
      bundesland: "NRW",
      ikNummer: "999999991",
      active: true,
      subscriptionStatus: "active",
    } as any)
    .returning({ id: tenants.id });
  TEST_TENANT_ID = tenant[0]!.id;

  const subA = await db
    .insert(subTenants)
    .values({ tenantId: TEST_TENANT_ID, name: "Sub A (Quelle)", isActive: true, isDraft: false })
    .returning({ id: subTenants.id });
  subTenantIdA = subA[0]!.id;

  const subB = await db
    .insert(subTenants)
    .values({
      tenantId: TEST_TENANT_ID,
      name: "Sub B (Nachfolger)",
      isActive: true,
      isDraft: false,
    })
    .returning({ id: subTenants.id });
  subTenantIdB = subB[0]!.id;

  const subC = await db
    .insert(subTenants)
    .values({ tenantId: TEST_TENANT_ID, name: "Sub C", isActive: true, isDraft: false })
    .returning({ id: subTenants.id });
  subTenantIdC = subC[0]!.id;

  app = await build();

  const loginRes = await app.inject({
    method: "POST",
    url: "/api/v1/auth/login",
    payload: { email: "admin@test.example", password: "admintest123" },
  });

  ADMIN_TOKEN =
    loginRes.statusCode === 200 ? (loginRes.json().data?.token ?? loginRes.json().token ?? "") : "";

  if (!ADMIN_TOKEN && TEST_TENANT_ID) {
    ADMIN_TOKEN = app.jwt.sign({
      id: "system",
      email: "system@test.example",
      tenantId: TEST_TENANT_ID,
      role: "admin",
    });
  }
});

afterAll(async () => {
  const tdb = createTenantDb(TEST_TENANT_ID as TenantId);
  await tdb.delete(subTenants).where(eq(subTenants.tenantId, TEST_TENANT_ID));
  try {
    await db.delete(tenants).where(eq(tenants.id, TEST_TENANT_ID));
  } catch {}

  await app.close();
});

describe("DELETE /api/v1/mandanten/:id — Soft-Delete", () => {
  it("should deactivate the tenant (set active: false)", async () => {
    const res = await app.inject({
      method: "DELETE",
      url: `/api/v1/mandanten/${TEST_TENANT_ID}`,
      headers: { authorization: `Bearer ${ADMIN_TOKEN}` },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.data).toBeDefined();
    expect(body.data.id).toBe(TEST_TENANT_ID);
    expect(body.data.active).toBe(false);
  });

  it("should return 409 when tenant is already deactivated", async () => {
    const res = await app.inject({
      method: "DELETE",
      url: `/api/v1/mandanten/${TEST_TENANT_ID}`,
      headers: { authorization: `Bearer ${ADMIN_TOKEN}` },
    });

    expect(res.statusCode).toBe(409);
  });
});

describe("GET /api/v1/mandanten/:id/teilmandanten/delete-targets", () => {
  it("should list available sub-tenants as delete targets", async () => {
    const res = await app.inject({
      method: "GET",
      url: `/api/v1/mandanten/${TEST_TENANT_ID}/teilmandanten/delete-targets`,
      headers: { authorization: `Bearer ${ADMIN_TOKEN}` },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.data).toBeDefined();
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThanOrEqual(2);
    const ids = body.data.map((s: any) => s.id);
    expect(ids).toContain(subTenantIdB);
    expect(ids).toContain(subTenantIdC);
  });
});

describe("DELETE /api/v1/mandanten/:id/teilmandanten/:teilId — Hard-Delete mit Datenmigration", () => {
  it("should reject self-deletion (successor = target)", async () => {
    const res = await app.inject({
      method: "DELETE",
      url: `/api/v1/mandanten/${TEST_TENANT_ID}/teilmandanten/${subTenantIdA}`,
      headers: { authorization: `Bearer ${ADMIN_TOKEN}` },
      payload: { successorId: subTenantIdA },
    });

    expect(res.statusCode).toBe(400);
  });

  it("should reject non-existent successor", async () => {
    const res = await app.inject({
      method: "DELETE",
      url: `/api/v1/mandanten/${TEST_TENANT_ID}/teilmandanten/${subTenantIdA}`,
      headers: { authorization: `Bearer ${ADMIN_TOKEN}` },
      payload: { successorId: "00000000-0000-0000-0000-000000000000" },
    });

    expect(res.statusCode).toBe(404);
  });

  it("should successfully delete sub-tenant and migrate data to successor", async () => {
    const res = await app.inject({
      method: "DELETE",
      url: `/api/v1/mandanten/${TEST_TENANT_ID}/teilmandanten/${subTenantIdA}`,
      headers: { authorization: `Bearer ${ADMIN_TOKEN}` },
      payload: { successorId: subTenantIdB },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.data.deletedId).toBe(subTenantIdA);
    expect(body.data.migratedTo).toBe(subTenantIdB);
  });

  it("should return 404 for already deleted sub-tenant", async () => {
    const res = await app.inject({
      method: "DELETE",
      url: `/api/v1/mandanten/${TEST_TENANT_ID}/teilmandanten/${subTenantIdA}`,
      headers: { authorization: `Bearer ${ADMIN_TOKEN}` },
      payload: { successorId: subTenantIdB },
    });

    expect(res.statusCode).toBe(404);
  });
});
