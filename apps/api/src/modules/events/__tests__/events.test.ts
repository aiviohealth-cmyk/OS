import { describe, it, expect, afterAll } from "vitest";
import { db, trackingEvents, eq } from "@aivio/db";
import { EventsService } from "../service.js";
import { EventTypes } from "../types.js";

describe("EventsService", () => {
  const svc = new EventsService();
  const insertedIds: string[] = [];

  afterAll(async () => {
    // Clean up test events
    for (const id of insertedIds) {
      await db.delete(trackingEvents).where(eq(trackingEvents.id, id));
    }
  });

  describe("track", () => {
    it("should ingest a single event and return it", async () => {
      const event = await svc.track({
        eventType: EventTypes.STAMMDATEN_PATIENT_CREATED,
        tenantId: "test-tenant-events",
        userId: "test-user-1",
        source: "server",
        properties: { patientId: "p-123" },
      });

      expect(event).toBeDefined();
      expect(event!.eventType).toBe(EventTypes.STAMMDATEN_PATIENT_CREATED);
      expect(event!.tenantId).toBe("test-tenant-events");
      expect(event!.userId).toBe("test-user-1");
      expect(event!.source).toBe("server");
      expect(event!.receivedAt).toBeInstanceOf(Date);

      if (event?.id) insertedIds.push(event.id);
    });

    it("should hash the IP address", async () => {
      const event = await svc.track(
        { eventType: EventTypes.USER_SIGNUP_COMPLETED, source: "web" },
        "203.0.113.1",
      );

      expect(event!.ipHash).toHaveLength(64); // SHA-256 hex
      expect(event!.ipHash).not.toBe("203.0.113.1");

      if (event?.id) insertedIds.push(event.id);
    });

    it("should accept anonymous events (no tenantId/userId)", async () => {
      const event = await svc.track({
        eventType: EventTypes.USER_SIGNUP_STARTED,
        sessionId: "sess-abc123",
        source: "web",
      });

      expect(event!.tenantId).toBeNull();
      expect(event!.userId).toBeNull();
      expect(event!.sessionId).toBe("sess-abc123");

      if (event?.id) insertedIds.push(event.id);
    });
  });

  describe("trackBatch", () => {
    it("should ingest multiple events at once", async () => {
      const events = await svc.trackBatch([
        { eventType: EventTypes.TRIAL_ACTIVATED, tenantId: "test-batch" },
        {
          eventType: EventTypes.ONBOARDING_WIZARD_STARTED,
          tenantId: "test-batch",
        },
        {
          eventType: EventTypes.ONBOARDING_WIZARD_COMPLETED,
          tenantId: "test-batch",
        },
      ]);

      expect(events).toHaveLength(3);
      for (const e of events) {
        expect(e.tenantId).toBe("test-batch");
        insertedIds.push(e.id);
      }
    });
  });

  describe("list", () => {
    it("should filter events by tenantId", async () => {
      const result = await svc.list({ tenantId: "test-tenant-events" });

      expect(result.data.length).toBeGreaterThanOrEqual(1);
      expect(result.total).toBeGreaterThanOrEqual(1);
      for (const e of result.data) {
        expect(e.tenantId).toBe("test-tenant-events");
      }
    });

    it("should filter events by eventType", async () => {
      const result = await svc.list({ eventType: EventTypes.TRIAL_ACTIVATED });

      expect(result.data.length).toBeGreaterThanOrEqual(1);
      for (const e of result.data) {
        expect(e.eventType).toBe(EventTypes.TRIAL_ACTIVATED);
      }
    });
  });

  describe("funnelSummary", () => {
    it("should return counts grouped by event type", async () => {
      const yesterday = new Date(Date.now() - 86400_000).toISOString();
      const tomorrow = new Date(Date.now() + 86400_000).toISOString();

      const result = await svc.funnelSummary({
        from: yesterday,
        to: tomorrow,
        tenantId: "test-batch",
      });

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThanOrEqual(1);
      for (const row of result) {
        expect(typeof row.eventType).toBe("string");
        expect(typeof row.count).toBe("number");
        expect(row.count).toBeGreaterThan(0);
      }
    });
  });
});
