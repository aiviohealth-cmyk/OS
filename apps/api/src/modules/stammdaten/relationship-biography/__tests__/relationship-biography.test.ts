import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createTestServer, clearDatabase } from "./test-utils";

vi.mock("~/plugins/events", () => ({
  default: {
    emit: vi.fn(),
  },
}));

describe("Relationship Biography API", () => {
  let server: any;
  let authToken: string;
  let testTenantId: string;
  let testClientId: string;

  beforeEach(async () => {
    server = await createTestServer();
    authToken = server.authToken;
    testTenantId = server.testTenantId;
    testClientId = server.testClientId;
  });

  afterEach(async () => {
    await clearDatabase();
  });

  it("should create a relationship biography", async () => {
    const response = await server.inject({
      method: "POST",
      url: `/api/v1/patients/${testClientId}/biography`,
      headers: { authorization: `Bearer ${authToken}` },
      payload: {
        biografieText: "Born in Berlin",
      },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json();
    expect(body.biografieText).toBe("Born in Berlin");
  });

  it("should get a relationship biography", async () => {
    const { db, relationshipBiography } = await import("@aivio/db");
    await db.insert(relationshipBiography).values({
      tenantId: testTenantId,
      clientId: testClientId,
      biografieText: "Born in Berlin",
      erstelltAm: new Date().toISOString().split("T")[0],
    });

    const response = await server.inject({
      method: "GET",
      url: `/api/v1/patients/${testClientId}/biography`,
      headers: { authorization: `Bearer ${authToken}` },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.biografieText).toBe("Born in Berlin");
  });

  it("should update a relationship biography", async () => {
    const { db, relationshipBiography } = await import("@aivio/db");
    await db.insert(relationshipBiography).values({
      tenantId: testTenantId,
      clientId: testClientId,
      biografieText: "Born in Berlin",
      erstelltAm: new Date().toISOString().split("T")[0],
    });

    const response = await server.inject({
      method: "PATCH",
      url: `/api/v1/patients/${testClientId}/biography`,
      headers: { authorization: `Bearer ${authToken}` },
      payload: {
        biografieText: "Born in Munich",
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.biografieText).toBe("Born in Munich");
  });
});
