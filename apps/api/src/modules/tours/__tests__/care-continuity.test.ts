import { describe, it, expect, vi, beforeEach } from "vitest";
import Fastify from "fastify";
import { registerCareContinuityRoutes } from "../routes/care-continuity.js";

// Mock db
vi.mock("@aivio/db", () => {
  const mockDb = {
    query: {
      careContinuity: {
        findFirst: vi.fn(),
      },
    },
    update: vi.fn(),
    insert: vi.fn(),
  };
  return {
    db: mockDb,
    careContinuity: { id: "id", clientId: "clientId", tenantId: "tenantId" },
    eq: vi.fn((a, b) => ({ eq: true, a, b })),
    and: vi.fn((...args) => ({ and: true, args })),
  };
});

// Mock EventsService
const mockTrack = vi.fn().mockResolvedValue({ id: "event-1" });
vi.mock("../../events/service.js", () => ({
  EventsService: vi.fn().mockImplementation(() => ({
    track: mockTrack,
  })),
}));

async function buildTestApp() {
  const app = Fastify();
  // Stub authenticate decorator
  app.decorate("authenticate", async () => {});
  app.addHook("preHandler", async (request: any) => {
    request.user = { tenantId: "tenant-test", userId: "user-test" };
  });
  await registerCareContinuityRoutes(app);
  await app.ready();
  return app;
}

describe("Care Continuity API", () => {
  let app: Awaited<ReturnType<typeof buildTestApp>>;

  beforeEach(async () => {
    vi.clearAllMocks();
    app = await buildTestApp();
  });

  describe("PATCH /api/v1/tour-assignments/:id/care-continuity", () => {
    it("should create new care continuity when none exists", async () => {
      const { db } = await import("@aivio/db");
      (db.query.careContinuity.findFirst as any).mockResolvedValue(undefined);
      const created = {
        id: "cc-1",
        tenantId: "tenant-test",
        clientId: "client-1",
        primaryCaregiverId: "staff-789",
        activeSince: null,
        changeAlertEnabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      (db.insert as any).mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([created]),
        }),
      });

      const response = await app.inject({
        method: "PATCH",
        url: "/api/v1/tour-assignments/client-1/care-continuity",
        payload: {
          primaryCaregiverId: "staff-789",
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body.data.primaryCaregiverId).toBe("staff-789");
      expect(mockTrack).not.toHaveBeenCalled();
    });

    it("should return 400 when primaryCaregiverId missing on new record", async () => {
      const { db } = await import("@aivio/db");
      (db.query.careContinuity.findFirst as any).mockResolvedValue(undefined);

      const response = await app.inject({
        method: "PATCH",
        url: "/api/v1/tour-assignments/client-1/care-continuity",
        payload: {},
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.payload);
      expect(body.error.code).toBe("VALIDATION_ERROR");
    });

    it("should update existing care continuity", async () => {
      const { db } = await import("@aivio/db");
      const existing = {
        id: "cc-1",
        tenantId: "tenant-test",
        clientId: "client-1",
        primaryCaregiverId: "staff-old",
        activeSince: null,
        changeAlertEnabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      (db.query.careContinuity.findFirst as any).mockResolvedValue(existing);
      const updated = { ...existing, primaryCaregiverId: "staff-new" };
      (db.update as any).mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([updated]),
          }),
        }),
      });

      const response = await app.inject({
        method: "PATCH",
        url: "/api/v1/tour-assignments/client-1/care-continuity",
        payload: {
          primaryCaregiverId: "staff-new",
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body.data.primaryCaregiverId).toBe("staff-new");
      expect(mockTrack).not.toHaveBeenCalled();
    });

    it("should emit STAMMDATEN_CARE_CONTINUITY_ACTIVATED event when activeSince is set", async () => {
      const { db } = await import("@aivio/db");
      (db.query.careContinuity.findFirst as any).mockResolvedValue(undefined);
      const created = {
        id: "cc-2",
        tenantId: "tenant-test",
        clientId: "client-2",
        primaryCaregiverId: "staff-789",
        activeSince: "2026-05-26",
        changeAlertEnabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      (db.insert as any).mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([created]),
        }),
      });

      const response = await app.inject({
        method: "PATCH",
        url: "/api/v1/tour-assignments/client-2/care-continuity",
        payload: {
          primaryCaregiverId: "staff-789",
          activeSince: "2026-05-26",
        },
      });

      expect(response.statusCode).toBe(200);
      expect(mockTrack).toHaveBeenCalledOnce();
      expect(mockTrack).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: "STAMMDATEN_CARE_CONTINUITY_ACTIVATED",
          tenantId: "tenant-test",
          userId: "user-test",
          properties: expect.objectContaining({
            clientId: "client-2",
            careContinuityId: "cc-2",
          }),
        })
      );
    });
  });
});
