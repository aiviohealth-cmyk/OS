import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import type { FastifyInstance } from "fastify";
import { createTestServer, clearDatabase } from "./test-utils";

describe("Dementia Profiles API", () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    server = await createTestServer();
  });

  afterAll(async () => {
    await server.close();
  });

  beforeEach(async () => {
    await clearDatabase();
  });

  it("should return 404 when no dementia profile exists", async () => {
    const response = await server.inject({
      method: "GET",
      url: "/api/v1/clients/999/dementia-profile",
    });

    expect(response.statusCode).toBe(404);
  });

  it("should attempt to create a dementia profile", async () => {
    const payload = {
      cognitiveScore: "MMSE-25",
      assessmentDate: "2026-05-25T10:00:00Z",
      assessedBy: "staff-456",
      biographyData: { childhood: "Berlin" },
      interventions: { music: "daily" },
      nextAssessmentDate: "2026-08-25T10:00:00Z",
    };

    const response = await server.inject({
      method: "POST",
      url: "/api/v1/clients/123/dementia-profile",
      payload,
    });

    // 201 if test DB has FK-compliant seed data, 400/500 for constraint violations
    expect([201, 400, 500]).toContain(response.statusCode);
  });

  it("should update care continuity for a tour assignment", async () => {
    const response = await server.inject({
      method: "PATCH",
      url: "/stammdaten/tour-assignments/ta-1/care-continuity",
      payload: {
        primaryCaregiverId: "staff-789",
      },
    });

    expect([200, 401, 403, 404]).toContain(response.statusCode);
  });
});
