import { describe, expect, it, beforeEach, vi } from "vitest";

const mockReply = (): any => ({
  raw: {
    write: vi.fn(),
  },
});

let sseBroker: typeof import("../services/sse-broker.js");

describe("SSE Broker — Zombie Connection Cleanup", () => {
  beforeEach(async () => {
    vi.resetModules();
    sseBroker = await import("../services/sse-broker.js");
  });

  describe("addSubscriber / removeSubscriber", () => {
    it("adds a subscriber for a tenant", () => {
      const reply = mockReply();
      sseBroker.addSubscriber("tenant-1", reply);
      sseBroker.broadcast("tenant-1", { type: "tour:status_changed", data: {} });
      expect(reply.raw.write).toHaveBeenCalled();
    });

    it("removes a subscriber by reply reference", () => {
      const reply = mockReply();
      sseBroker.addSubscriber("tenant-1", reply);
      sseBroker.removeSubscriber("tenant-1", reply);
      sseBroker.broadcast("tenant-1", { type: "tour:status_changed", data: {} });
      expect(reply.raw.write).not.toHaveBeenCalled();
    });

    it("handles removeSubscriber for unknown tenant", () => {
      const reply = mockReply();
      expect(() => sseBroker.removeSubscriber("nonexistent", reply)).not.toThrow();
    });
  });

  describe("zombie detection via failed write attempts", () => {
    it("removes subscriber after MAX_FAILED_ATTEMPTS failed writes", () => {
      const reply = mockReply();
      reply.raw.write.mockReturnValue(false);
      sseBroker.addSubscriber("tenant-1", reply);

      for (let i = 0; i < 4; i++) {
        sseBroker.broadcast("tenant-1", { type: "tour:status_changed", data: {} });
      }

      const secondReply = mockReply();
      sseBroker.addSubscriber("tenant-1", secondReply);

      const callCountBefore = reply.raw.write.mock.calls.length;
      sseBroker.broadcast("tenant-1", { type: "tour:status_changed", data: {} });
      expect(reply.raw.write).toHaveBeenCalledTimes(callCountBefore);
      expect(secondReply.raw.write).toHaveBeenCalled();
    });

    it("resets failedAttempts after a successful write", () => {
      const reply = mockReply();
      reply.raw.write.mockReturnValueOnce(false).mockReturnValueOnce(false).mockReturnValue(true);
      sseBroker.addSubscriber("tenant-1", reply);

      sseBroker.broadcast("tenant-1", { type: "tour:status_changed", data: {} });
      sseBroker.broadcast("tenant-1", { type: "tour:status_changed", data: {} });
      sseBroker.broadcast("tenant-1", { type: "tour:status_changed", data: {} });

      expect(reply.raw.write).toHaveBeenCalledTimes(3);
    });

    it("zombie cleanup via sendHeartbeat write failures", () => {
      const reply = mockReply();
      reply.raw.write.mockReturnValue(false);
      sseBroker.addSubscriber("tenant-1", reply);

      for (let i = 0; i < 4; i++) {
        sseBroker.sendHeartbeat("tenant-1");
      }

      const secondReply = mockReply();
      sseBroker.addSubscriber("tenant-1", secondReply);

      const callCountBefore = reply.raw.write.mock.calls.length;
      sseBroker.sendHeartbeat("tenant-1");
      expect(reply.raw.write).toHaveBeenCalledTimes(callCountBefore);
      expect(secondReply.raw.write).toHaveBeenCalled();
    });

    it("handles write exceptions as failed attempts", () => {
      const reply = mockReply();
      reply.raw.write.mockImplementation(() => {
        throw new Error("socket error");
      });
      sseBroker.addSubscriber("tenant-1", reply);

      for (let i = 0; i < 4; i++) {
        sseBroker.broadcast("tenant-1", { type: "tour:status_changed", data: {} });
      }

      const secondReply = mockReply();
      sseBroker.addSubscriber("tenant-1", secondReply);

      const callCountBefore = reply.raw.write.mock.calls.length;
      sseBroker.broadcast("tenant-1", { type: "tour:status_changed", data: {} });
      expect(reply.raw.write).toHaveBeenCalledTimes(callCountBefore);
    });
  });

  describe("broadcast with mixed subscribers", () => {
    it("only broadcasts to active subscribers", () => {
      const activeReply = mockReply();
      const zombieReply = mockReply();
      zombieReply.raw.write.mockReturnValue(false);
      sseBroker.addSubscriber("tenant-1", activeReply);
      sseBroker.addSubscriber("tenant-1", zombieReply);

      for (let i = 0; i < 4; i++) {
        sseBroker.broadcast("tenant-1", { type: "tour:status_changed", data: {} });
      }

      const zombieCallCount = zombieReply.raw.write.mock.calls.length;
      activeReply.raw.write.mockClear();
      sseBroker.broadcast("tenant-1", { type: "tour:status_changed", data: {} });

      expect(activeReply.raw.write).toHaveBeenCalled();
      expect(zombieReply.raw.write).toHaveBeenCalledTimes(zombieCallCount);
    });
  });

  describe("multi-tenant isolation", () => {
    it("broadcasts only to the specified tenant", () => {
      const reply1 = mockReply();
      const reply2 = mockReply();
      sseBroker.addSubscriber("tenant-1", reply1);
      sseBroker.addSubscriber("tenant-2", reply2);

      sseBroker.broadcast("tenant-1", { type: "tour:status_changed", data: { id: "1" } });

      expect(reply1.raw.write).toHaveBeenCalled();
      expect(reply2.raw.write).not.toHaveBeenCalled();
    });

    it("does not clean up zombies across tenant boundaries", () => {
      const reply1 = mockReply();
      reply1.raw.write.mockReturnValue(false);
      const reply2 = mockReply();
      sseBroker.addSubscriber("tenant-1", reply1);
      sseBroker.addSubscriber("tenant-2", reply2);

      for (let i = 0; i < 4; i++) {
        sseBroker.broadcast("tenant-1", { type: "tour:status_changed", data: {} });
      }

      sseBroker.broadcast("tenant-2", { type: "tour:status_changed", data: {} });
      expect(reply2.raw.write).toHaveBeenCalled();
    });
  });
});
