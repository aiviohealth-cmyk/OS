import { describe, it, expect, vi, beforeEach } from "vitest";
import { z } from "zod";

// ─── Schema validation tests (no DB required) ─────────────────────────────

const createTourSchema = z.object({
  staffId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"),
  status: z.enum(["draft", "scheduled", "in_progress", "completed"]).optional(),
  notes: z.string().optional(),
});

const updateTourSchema = z.object({
  staffId: z.string().min(1).optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  status: z.enum(["draft", "scheduled", "in_progress", "completed"]).optional(),
  notes: z.string().optional(),
});

const checkEventSchema = z.object({
  clientTimestamp: z.string().datetime().optional(),
  gpsLat: z.number().optional(),
  gpsLng: z.number().optional(),
  deviceId: z.string().optional(),
});

describe("createTourSchema", () => {
  it("accepts a valid tour payload", () => {
    const result = createTourSchema.safeParse({
      staffId: "staff-001",
      date: "2026-05-01",
    });
    expect(result.success).toBe(true);
  });

  it("defaults status to undefined (optional)", () => {
    const result = createTourSchema.safeParse({
      staffId: "s1",
      date: "2026-05-01",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.status).toBeUndefined();
  });

  it("rejects missing staffId", () => {
    const result = createTourSchema.safeParse({ date: "2026-05-01" });
    expect(result.success).toBe(false);
  });

  it("rejects badly formatted date", () => {
    const result = createTourSchema.safeParse({
      staffId: "s1",
      date: "01.05.2026",
    });
    expect(result.success).toBe(false);
  });

  it("accepts all valid status values", () => {
    for (const status of [
      "draft",
      "scheduled",
      "in_progress",
      "completed",
    ] as const) {
      const result = createTourSchema.safeParse({
        staffId: "s1",
        date: "2026-05-01",
        status,
      });
      expect(result.success).toBe(true);
    }
  });

  it("rejects unknown status", () => {
    const result = createTourSchema.safeParse({
      staffId: "s1",
      date: "2026-05-01",
      status: "cancelled",
    });
    expect(result.success).toBe(false);
  });
});

describe("updateTourSchema", () => {
  it("accepts an empty patch", () => {
    const result = updateTourSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it("accepts partial updates", () => {
    const result = updateTourSchema.safeParse({ status: "in_progress" });
    expect(result.success).toBe(true);
  });

  it("rejects invalid date format", () => {
    const result = updateTourSchema.safeParse({ date: "2026/05/01" });
    expect(result.success).toBe(false);
  });
});

describe("checkEventSchema", () => {
  it("accepts an empty body (all fields optional)", () => {
    const result = checkEventSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it("accepts valid GPS coordinates", () => {
    const result = checkEventSchema.safeParse({
      gpsLat: 51.5074,
      gpsLng: -0.1278,
    });
    expect(result.success).toBe(true);
  });

  it("accepts a valid ISO clientTimestamp", () => {
    const result = checkEventSchema.safeParse({
      clientTimestamp: "2026-05-01T08:00:00.000Z",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a non-datetime clientTimestamp", () => {
    const result = checkEventSchema.safeParse({
      clientTimestamp: "not-a-date",
    });
    expect(result.success).toBe(false);
  });

  it("accepts deviceId", () => {
    const result = checkEventSchema.safeParse({ deviceId: "device-abc-123" });
    expect(result.success).toBe(true);
  });
});

// ─── SSE broker tests (in-memory, no DB) ──────────────────────────────────

describe("SSE broker", async () => {
  // Dynamically import to get a fresh module state per test suite
  const { addSubscriber, removeSubscriber, broadcast, sendHeartbeat } =
    await import("../services/sse-broker.js");

  const makeReply = () => {
    const written: string[] = [];
    return {
      raw: {
        write: vi.fn((data: string) => written.push(data)),
      },
      _written: written,
    } as unknown as import("fastify").FastifyReply & { _written: string[] };
  };

  it("broadcasts to subscribers of a tenant", () => {
    const tenantId = "tenant-broadcast-test";
    const reply = makeReply();

    addSubscriber(tenantId, reply);
    broadcast(tenantId, { type: "tour:status_changed", data: { id: "t1" } });

    expect((reply as any)._written.length).toBe(1);
    expect((reply as any)._written[0]).toContain("tour:status_changed");

    removeSubscriber(tenantId, reply);
  });

  it("does not broadcast to other tenants", () => {
    const tenantA = "tenant-a";
    const tenantB = "tenant-b";
    const replyA = makeReply();

    addSubscriber(tenantA, replyA);
    broadcast(tenantB, { type: "visit:checkin", data: { visitId: "v1" } });

    expect((replyA as any)._written.length).toBe(0);
    removeSubscriber(tenantA, replyA);
  });

  it("removes subscriber on disconnect", () => {
    const tenantId = "tenant-remove-test";
    const reply = makeReply();

    addSubscriber(tenantId, reply);
    removeSubscriber(tenantId, reply);
    broadcast(tenantId, { type: "visit:checkout", data: {} });

    expect((reply as any)._written.length).toBe(0);
  });

  it("sendHeartbeat writes a comment-style ping", () => {
    const tenantId = "tenant-heartbeat-test";
    const reply = makeReply();

    addSubscriber(tenantId, reply);
    sendHeartbeat(tenantId);

    expect((reply as any)._written[0]).toMatch(/^: heartbeat/);
    removeSubscriber(tenantId, reply);
  });

  it("handles write error gracefully (removes dead subscriber)", () => {
    const tenantId = "tenant-error-test";
    const badReply = {
      raw: {
        write: vi.fn(() => {
          throw new Error("stream closed");
        }),
      },
    } as unknown as import("fastify").FastifyReply;

    addSubscriber(tenantId, badReply);
    expect(() =>
      broadcast(tenantId, { type: "visit:checkin", data: {} }),
    ).not.toThrow();
  });
});
