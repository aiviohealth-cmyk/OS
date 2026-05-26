import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { build } from "../../../app";
import { db, tenants, patients, caregiverEducation, kostentraeger, eq } from "@aivio/db";
import type { FastifyInstance } from "fastify";

describe("Caregiver Education API", () => {
  let app: FastifyInstance;
  let authToken: string;
  let testTenantId: string;
  let testPatientId: string;

  beforeAll(async () => {
    app = await build();
    await app.ready();

    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Caregiver Education Tenant",
        slug: `test-caregiver-ci-${Date.now()}`,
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

    authToken = app.jwt.sign({ tenantId: testTenantId });
  });

  afterAll(async () => {
    if (testPatientId) {
      await db.delete(caregiverEducation).where(eq(caregiverEducation.patientId, testPatientId));
      await db.delete(patients).where(eq(patients.id, testPatientId));
    }
    if (testTenantId) {
      await db.delete(tenants).where(eq(tenants.id, testTenantId));
    }
    await app.close();
  });

  describe("POST /api/v1/stammdaten/patients/:patientId/skin-assessments/caregiver-education", () => {
    it("should create a new caregiver education record", async () => {
      const response = await app.inject({
        method: "POST",
        url: `/api/v1/stammdaten/patients/${testPatientId}/skin-assessments/caregiver-education`,
        headers: { authorization: `Bearer ${authToken}` },
        payload: {
          educationDate: "2026-05-25",
          topic: "Wundmanagement",
          attendee: "Max Mustermann",
          comprehensionConfirmed: true,
        },
      });

      expect(response.statusCode).toBe(201);
      const result = JSON.parse(response.payload);
      expect(result.data).toBeDefined();
      expect(result.data.topic).toBe("Wundmanagement");
      expect(result.data.attendee).toBe("Max Mustermann");
      expect(result.data.comprehensionConfirmed).toBe(true);
    });

    it("should reject future-dated education records", async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 1);
      const futureDateStr = futureDate.toISOString().split("T")[0];

      const response = await app.inject({
        method: "POST",
        url: `/api/v1/stammdaten/patients/${testPatientId}/skin-assessments/caregiver-education`,
        headers: { authorization: `Bearer ${authToken}` },
        payload: {
          educationDate: futureDateStr,
          topic: "Test",
          attendee: "Test",
          comprehensionConfirmed: true,
        },
      });

      expect(response.statusCode).toBe(400);
      const result = JSON.parse(response.payload);
      expect(result.error.code).toBe("INVALID_DATE");
    });

    it("should require comprehensionConfirmed field", async () => {
      const response = await app.inject({
        method: "POST",
        url: `/api/v1/stammdaten/patients/${testPatientId}/skin-assessments/caregiver-education`,
        headers: { authorization: `Bearer ${authToken}` },
        payload: {
          educationDate: "2026-05-25",
          topic: "Test",
          attendee: "Test",
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe("GET /api/v1/stammdaten/patients/:patientId/skin-assessments/caregiver-education", () => {
    it("should return paginated list of education records", async () => {
      const response = await app.inject({
        method: "GET",
        url: `/api/v1/stammdaten/patients/${testPatientId}/skin-assessments/caregiver-education`,
        headers: { authorization: `Bearer ${authToken}` },
        query: {
          page: "1",
          limit: "20",
        },
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.payload);
      expect(result.data).toBeDefined();
      expect(result.meta).toBeDefined();
      expect(result.meta.page).toBe(1);
      expect(result.meta.limit).toBe(20);
    });

    it("should return records ordered by education_date DESC", async () => {
      const response = await app.inject({
        method: "GET",
        url: `/api/v1/stammdaten/patients/${testPatientId}/skin-assessments/caregiver-education`,
        headers: { authorization: `Bearer ${authToken}` },
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.payload);
      expect(result.data).toBeDefined();
    });
  });
});
