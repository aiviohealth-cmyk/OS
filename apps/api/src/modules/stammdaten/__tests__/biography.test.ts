import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { build } from "../../../app";
import { db, tenants, patients, kostentraeger, eq } from "@aivio/db";
import type { FastifyInstance } from "fastify";

describe("Biography API", () => {
  let app: FastifyInstance;
  let authToken: string;
  let testTenantId: string;
  let testPatientId: string;
  const nonExistentClientId = "ffffffff-ffff-ffff-ffff-ffffffffffff";

  beforeAll(async () => {
    app = await build();
    await app.ready();

    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Biography Tenant",
        slug: `test-biography-ci-${Date.now()}`,
        bundesland: "NRW",
        subscriptionStatus: "active",
      })
      .returning();
    testTenantId = tenant!.id;

    const [kt] = await db
      .insert(kostentraeger)
      .values({ tenantId: testTenantId, name: "Test AOK", type: "pflegekasse" })
      .returning();

    const [patient] = await db
      .insert(patients)
      .values({
        tenantId: testTenantId,
        firstName: "Test",
        lastName: "Patient",
        dateOfBirth: "1960-01-01",
        pflegeGrad: "pg2",
        kostentraegerId: kt!.id,
        street: "Teststraße",
        houseNumber: "1",
        postalCode: "12345",
        city: "Teststadt",
      })
      .returning();
    testPatientId = patient!.id;

    authToken = app.jwt.sign({ tenantId: testTenantId, sub: "test-user" });
  });

  afterAll(async () => {
    if (testTenantId) {
      await db.delete(tenants).where(eq(tenants.id, testTenantId));
    }
    await app.close();
  });

  describe("GET /api/v1/clients/:clientId/biography", () => {
    it("should return 404 when no biography exists", async () => {
      const response = await app.inject({
        method: "GET",
        url: `/api/v1/clients/${nonExistentClientId}/biography`,
        headers: { authorization: `Bearer ${authToken}` },
      });

      expect(response.statusCode).toBe(404);
      expect(JSON.parse(response.payload)).toEqual({
        error: "Biography not found",
      });
    });
  });

  describe("PATCH /api/v1/clients/:clientId/biography/:field", () => {
    it("should create biography entry for a field", async () => {
      const response = await app.inject({
        method: "PATCH",
        url: `/api/v1/clients/${testPatientId}/biography/lebensgeschichte`,
        headers: { authorization: `Bearer ${authToken}` },
        payload: {
          inhalt: "Test Lebensgeschichte",
        },
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.payload);
      expect(result.success).toBe(true);
      expect(result.entry.feld).toBe("lebensgeschichte");
      expect(result.entry.inhalt).toBe("Test Lebensgeschichte");
    });

    it("should return 400 for invalid field", async () => {
      const response = await app.inject({
        method: "PATCH",
        url: `/api/v1/clients/${testPatientId}/biography/invalid_field`,
        headers: { authorization: `Bearer ${authToken}` },
        payload: {
          inhalt: "Test",
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe("POST /api/v1/clients/:clientId/biography/angehoerige-access", () => {
    it("should return 400 when consentDate is missing", async () => {
      const response = await app.inject({
        method: "POST",
        url: `/api/v1/clients/${testPatientId}/biography/angehoerige-access`,
        headers: { authorization: `Bearer ${authToken}` },
        payload: {
          email: "test@example.com",
        },
      });

      // Fastify schema validation returns 400 for missing required field
      expect(response.statusCode).toBe(400);
    });

    it("should return 403 when staffId is missing in user context", async () => {
      const response = await app.inject({
        method: "POST",
        url: `/api/v1/clients/${testPatientId}/biography/angehoerige-access`,
        headers: { authorization: `Bearer ${authToken}` },
        payload: {
          email: "test@example.com",
          consentDate: "2026-05-25T10:00:00Z",
        },
      });

      // staffId is missing in test token → 403
      expect(response.statusCode).toBe(403);
    });
  });
});
