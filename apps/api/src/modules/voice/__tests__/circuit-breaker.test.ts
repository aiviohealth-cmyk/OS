import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  AnthropicCircuitBreaker,
  CircuitOpenError,
} from "../services/circuit-breaker.js";

describe("AnthropicCircuitBreaker", () => {
  let cb: AnthropicCircuitBreaker;

  beforeEach(() => {
    cb = new AnthropicCircuitBreaker({
      failureThreshold: 3,
      recoveryTimeoutMs: 30_000,
      successThreshold: 1,
    });
  });

  describe("CLOSED state (normal operation)", () => {
    it("passes through successful calls", async () => {
      const result = await cb.execute(async () => "ok");
      expect(result).toBe("ok");
    });

    it("initial state is closed with 0 failures", () => {
      const status = cb.getStatus();
      expect(status.state).toBe("closed");
      expect(status.failureCount).toBe(0);
      expect(status.lastFailureAt).toBeNull();
    });

    it("resets failureCount on success after partial failures", async () => {
      const fail = () => Promise.reject(new Error("boom"));
      await expect(cb.execute(fail)).rejects.toThrow("boom");
      await expect(cb.execute(fail)).rejects.toThrow("boom");
      // Two failures, still closed — reset on next success
      await cb.execute(async () => "ok");
      expect(cb.getStatus().failureCount).toBe(0);
    });
  });

  describe("CLOSED → OPEN transition", () => {
    it("opens circuit after failureThreshold failures", async () => {
      const fail = () => Promise.reject(new Error("ANTHROPIC timeout"));
      await expect(cb.execute(fail)).rejects.toThrow();
      await expect(cb.execute(fail)).rejects.toThrow();
      await expect(cb.execute(fail)).rejects.toThrow();
      expect(cb.getStatus().state).toBe("open");
    });

    it("records lastFailureAt when opening", async () => {
      const fail = () => Promise.reject(new Error("err"));
      for (let i = 0; i < 3; i++)
        await expect(cb.execute(fail)).rejects.toThrow();
      expect(cb.getStatus().lastFailureAt).toBeInstanceOf(Date);
    });
  });

  describe("OPEN state (circuit tripped)", () => {
    beforeEach(async () => {
      // Trip the circuit
      const fail = () => Promise.reject(new Error("err"));
      for (let i = 0; i < 3; i++)
        await expect(cb.execute(fail)).rejects.toThrow();
      expect(cb.getStatus().state).toBe("open");
    });

    it("throws CircuitOpenError immediately without calling fn", async () => {
      const fn = vi.fn().mockResolvedValue("should not be called");
      await expect(cb.execute(fn)).rejects.toThrow(CircuitOpenError);
      expect(fn).not.toHaveBeenCalled();
    });

    it("CircuitOpenError has expected properties", async () => {
      try {
        await cb.execute(async () => "x");
      } catch (e) {
        expect(e).toBeInstanceOf(CircuitOpenError);
        expect((e as CircuitOpenError).circuitState).toBe("open");
        expect((e as CircuitOpenError).name).toBe("CircuitOpenError");
        expect((e as CircuitOpenError).message).toContain("ANTHROPIC");
      }
    });

    it("stays open if recovery timeout has not elapsed", async () => {
      // lastFailureAt is recent — should stay open
      await expect(cb.execute(async () => "x")).rejects.toThrow(
        CircuitOpenError,
      );
      expect(cb.getStatus().state).toBe("open");
    });
  });

  describe("OPEN → HALF_OPEN transition", () => {
    it("transitions to half_open after recovery timeout", async () => {
      const fail = () => Promise.reject(new Error("err"));
      // Use a very short recovery timeout for this test
      cb = new AnthropicCircuitBreaker({
        failureThreshold: 3,
        recoveryTimeoutMs: 10,
        successThreshold: 1,
      });
      for (let i = 0; i < 3; i++)
        await expect(cb.execute(fail)).rejects.toThrow();
      expect(cb.getStatus().state).toBe("open");

      // Wait for recovery timeout
      await new Promise((r) => setTimeout(r, 20));

      // Next call should try HALF_OPEN
      const result = await cb.execute(async () => "recovered");
      expect(result).toBe("recovered");
      expect(cb.getStatus().state).toBe("closed");
    });

    it("returns to OPEN on failure in HALF_OPEN", async () => {
      cb = new AnthropicCircuitBreaker({
        failureThreshold: 3,
        recoveryTimeoutMs: 10,
        successThreshold: 1,
      });
      const fail = () => Promise.reject(new Error("still broken"));
      for (let i = 0; i < 3; i++)
        await expect(cb.execute(fail)).rejects.toThrow();

      await new Promise((r) => setTimeout(r, 20));

      // Attempt fails in HALF_OPEN → back to OPEN
      await expect(cb.execute(fail)).rejects.toThrow("still broken");
      expect(cb.getStatus().state).toBe("open");
    });
  });

  describe("HALF_OPEN → CLOSED transition", () => {
    it("closes after successThreshold successes in half_open", async () => {
      cb = new AnthropicCircuitBreaker({
        failureThreshold: 2,
        recoveryTimeoutMs: 10,
        successThreshold: 2,
      });
      const fail = () => Promise.reject(new Error("err"));
      for (let i = 0; i < 2; i++)
        await expect(cb.execute(fail)).rejects.toThrow();
      await new Promise((r) => setTimeout(r, 20));

      // First success — still half_open (successThreshold=2)
      await cb.execute(async () => "first");
      expect(cb.getStatus().state).toBe("half_open");

      // Second success — closes
      await cb.execute(async () => "second");
      expect(cb.getStatus().state).toBe("closed");
      expect(cb.getStatus().failureCount).toBe(0);
    });
  });

  describe("getStatus", () => {
    it("returns current state snapshot", async () => {
      const fail = () => Promise.reject(new Error("oops"));
      await expect(cb.execute(fail)).rejects.toThrow();
      const { state, failureCount, lastFailureAt } = cb.getStatus();
      expect(state).toBe("closed");
      expect(failureCount).toBe(1);
      expect(lastFailureAt).toBeInstanceOf(Date);
    });
  });

  describe("_reset helper", () => {
    it("resets all state back to closed", async () => {
      const fail = () => Promise.reject(new Error("err"));
      for (let i = 0; i < 3; i++)
        await expect(cb.execute(fail)).rejects.toThrow();
      expect(cb.getStatus().state).toBe("open");
      cb._reset();
      expect(cb.getStatus().state).toBe("closed");
      expect(cb.getStatus().failureCount).toBe(0);
    });
  });
});
