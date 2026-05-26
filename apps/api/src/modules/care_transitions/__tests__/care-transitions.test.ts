import { describe, it, expect, beforeEach, afterEach } from "vitest";
import type { FastifyInstance } from "fastify";
import { careTransitions, db, eq, tenants, patients, kostentraeger } from "@aivio/db";
import { createTestServer } from "../../../test-utils";

const mockUserId = "user-123";

describe("Care Transitions API", () => {
  let server: FastifyInstance;
  let token: string;
  let createdId: string;
  let testTenantId: string;
  let testPatientId: string;
  let testPatientId2: string;

  beforeEach(async () => {
    server = await createTestServer();

    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Care Transitions Tenant",
        slug: `test-care-trans-ci-${Date.now()}`,
        bundesland: "NRW",
        subscriptionStatus: "active",
      })
      .returning();
    testTenantId = tenant!.id;

    const [kt] = await db
      .insert(kostentraeger)
      .values({ tenantId: testTenantId, name: "Test AOK", type: "pflegekasse" })
      .returning();

    const [patient1] = await db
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
    testPatientId = patient1!.id;

    const [patient2] = await db
      .insert(patients)
      .values({
        tenantId: testTenantId,
        firstName: "Test",
        lastName: "Patient2",
        dateOfBirth: "1961-01-01",
        pflegeGrad: "pg2",
        kostentraegerId: kt!.id,
        street: "Teststraße",
        houseNumber: "2",
        postalCode: "12345",
        city: "Teststadt",
      })
      .returning();
    testPatientId2 = patient2!.id;

    token = server.jwt.sign({ tenantId: testTenantId, id: mockUserId, role: "admin" });
    await db.delete(careTransitions).where(eq(careTransitions.tenantId, testTenantId));
  });

  afterEach(async () => {
    await db.delete(careTransitions).where(eq(careTransitions.tenantId, testTenantId));
    await db.delete(tenants).where(eq(tenants.id, testTenantId));
    await server.close();
  });

  it("should create a care transition", async () => {
    const response = await server.inject({
      method: "POST",
      url: "/api/v1/care-transitions",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      payload: {
        clientId: testPatientId,
        sourceType: "hospital",
        sourceName: "Test Hospital",
        transitionDate: "2026-05-25",
        status: "in_progress",
      },
    });

    expect(response.statusCode).toBe(201);
    const data = response.json().data;
    expect(data).toMatchObject({
      clientId: testPatientId,
      sourceType: "hospital",
      sourceName: "Test Hospital",
      transitionDate: "2026-05-25",
      status: "in_progress",
    });
    createdId = data.id;
  });

  it("should get a care transition by id", async () => {
    const createResponse = await server.inject({
      method: "POST",
      url: "/api/v1/care-transitions",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      payload: {
        clientId: testPatientId,
        sourceType: "hospital",
        transitionDate: "2026-05-25",
      },
    });

    const id = createResponse.json().data.id;

    const response = await server.inject({
      method: "GET",
      url: `/api/v1/care-transitions/${id}`,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    expect(response.statusCode).toBe(200);
    const data = response.json().data;
    expect(data.id).toBe(id);
    expect(data.clientId).toBe(testPatientId);
    expect(data.sourceType).toBe("hospital");
  });

  it("should get care transition by client id", async () => {
    await server.inject({
      method: "POST",
      url: "/api/v1/care-transitions",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      payload: {
        clientId: testPatientId2,
        sourceType: "hospital",
        transitionDate: "2026-05-25",
      },
    });

    const response = await server.inject({
      method: "GET",
      url: `/api/v1/care-transitions/client/${testPatientId2}`,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    expect(response.statusCode).toBe(200);
    const data = response.json().data;
    expect(data.clientId).toBe(testPatientId2);
    expect(data.sourceType).toBe("hospital");
  });

  it("should update a care transition", async () => {
    const createResponse = await server.inject({
      method: "POST",
      url: "/api/v1/care-transitions",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      payload: {
        clientId: testPatientId,
        sourceType: "hospital",
        transitionDate: "2026-05-25",
      },
    });

    const id = createResponse.json().data.id;

    const response = await server.inject({
      method: "PATCH",
      url: `/api/v1/care-transitions/${id}`,
      headers: {
        Authorization: `Bearer ${token}`,
      },
      payload: {
        status: "completed",
        notes: "Patient successfully transitioned",
      },
    });

    expect(response.statusCode).toBe(200);
    const data = response.json().data;
    expect(data.status).toBe("completed");
    expect(data.notes).toBe("Patient successfully transitioned");
  });

  it("should delete a care transition", async () => {
    const createResponse = await server.inject({
      method: "POST",
      url: "/api/v1/care-transitions",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      payload: {
        clientId: testPatientId,
        sourceType: "hospital",
        transitionDate: "2026-05-25",
      },
    });

    const id = createResponse.json().data.id;

    const response = await server.inject({
      method: "DELETE",
      url: `/api/v1/care-transitions/${id}`,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    expect(response.statusCode).toBe(204);

    const getResponse = await server.inject({
      method: "GET",
      url: `/api/v1/care-transitions/${id}`,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    expect(getResponse.statusCode).toBe(404);
  });

  it("should validate required fields on create", async () => {
    const response = await server.inject({
      method: "POST",
      url: "/api/v1/care-transitions",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      payload: {},
    });

    expect(response.statusCode).toBe(400);
  });

  it("should validate transition date format", async () => {
    const response = await server.inject({
      method: "POST",
      url: "/api/v1/care-transitions",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      payload: {
        clientId: testPatientId,
        sourceType: "hospital",
        transitionDate: "invalid-date",
      },
    });

    expect(response.statusCode).toBe(400);
  });
});
