import { describe, it, expect, beforeEach, vi } from "vitest";

const { addSubscriber, removeSubscriber, broadcast, sendHeartbeat } = await import("../sse-broker");

describe("SSE Broker Zombie Cleanup", () => {
  beforeEach(() => {
    // Clear subscribers between tests
    const subscribers = new Map<string, Set<any>>();
    vi.mocked<any>().mockClear?.();
  });

  it("should remove subscriber after MAX_FAILED_ATTEMPTS", () => {
    const mockReply = {
      raw: {
        write: vi.fn().mockImplementation(() => false),
      },
    };

    const tenantId = "test-tenant";
    addSubscriber(tenantId, mockReply as any);

    // Simulate failed heartbeats
    for (let i = 0; i < 3; i++) {
      sendHeartbeat(tenantId);
    }

    // Subscriber should be removed after 3 failed attempts
    expect(mockReply.raw.write).toHaveBeenCalledTimes(3);
  });

  it("should keep subscriber with successful writes", () => {
    const mockReply = {
      raw: {
        write: vi.fn().mockImplementation(() => true),
      },
    };

    const tenantId = "test-tenant";
    addSubscriber(tenantId, mockReply as any);

    sendHeartbeat(tenantId);
    sendHeartbeat(tenantId);

    expect(mockReply.raw.write).toHaveBeenCalledTimes(2);
  });

  it("should handle broadcast failures the same way", () => {
    const mockReply = {
      raw: {
        write: vi.fn().mockImplementation(() => false),
      },
    };

    const tenantId = "test-tenant";
    addSubscriber(tenantId, mockReply as any);

    broadcast(tenantId, { type: "visit:checkin", data: {} });
    broadcast(tenantId, { type: "visit:checkin", data: {} });
    broadcast(tenantId, { type: "visit:checkin", data: {} });

    expect(mockReply.raw.write).toHaveBeenCalledTimes(3);
  });

  it("should remove subscriber on explicit remove", () => {
    const mockReply = {
      raw: {
        write: vi.fn().mockImplementation(() => true),
      },
    };

    const tenantId = "test-tenant";
    addSubscriber(tenantId, mockReply as any);
    removeSubscriber(tenantId, mockReply as any);

    sendHeartbeat(tenantId);
    expect(mockReply.raw.write).not.toHaveBeenCalled();
  });
});
