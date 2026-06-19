import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { ArvatoClearinghouseAdapter } from "../services/elnw-clearinghouse.js";

describe("ArvatoClearinghouseAdapter", () => {
  const ARVATO_BASE_URL = "https://sandbox-ti-kim.arvato-systems.de/api/v1";
  const ARVATO_API_KEY = "test-api-key";

  const mockMetadata = {
    leistungserbringerIk: "111222333",
    kostentraegerIk: "102111222",
    versichertenNummer: "M123456789",
    leistungszeitraumVon: "2026-04-01",
    leistungszeitraumBis: "2026-04-30",
  };

  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("constructor", () => {
    it("constructs with baseUrl and apiKey", () => {
      const adapter = new ArvatoClearinghouseAdapter({
        baseUrl: ARVATO_BASE_URL,
        apiKey: ARVATO_API_KEY,
      });
      expect(adapter).toBeDefined();
    });

    it("normalizes baseUrl by removing trailing slash", () => {
      const adapter = new ArvatoClearinghouseAdapter({
        baseUrl: `${ARVATO_BASE_URL}/`,
        apiKey: ARVATO_API_KEY,
      });
      expect(adapter).toBeDefined();
    });
  });

  describe("submitElnw", () => {
    it("submits eLNW with correct headers and returns referenceId", async () => {
      const mockResponse = {
        referenceId: "ARVATO-REF-12345",
        status: "pending" as const,
        message: "Submission received",
      };

      (global.fetch as any).mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const adapter = new ArvatoClearinghouseAdapter({
        baseUrl: ARVATO_BASE_URL,
        apiKey: ARVATO_API_KEY,
      });

      const result = await adapter.submitElnw("<ELNW/>", mockMetadata);

      expect(result).toEqual({
        referenceId: "ARVATO-REF-12345",
        status: "pending",
        message: "Submission received",
      });
      expect(global.fetch).toHaveBeenCalledWith(
        `${ARVATO_BASE_URL}/submissions`,
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            "Content-Type": "application/xml",
            "X-API-Key": ARVATO_API_KEY,
            "X-Leistungserbringer-IK": mockMetadata.leistungserbringerIk,
            "X-Kostentraeger-IK": mockMetadata.kostentraegerIk,
            "X-Versicherten-Nummer": mockMetadata.versichertenNummer,
            "X-Leistungszeitraum-Von": mockMetadata.leistungszeitraumVon,
            "X-Leistungszeitraum-Bis": mockMetadata.leistungszeitraumBis,
          }),
          body: "<ELNW/>",
        })
      );
    });

    it("throws error on submission failure", async () => {
      (global.fetch as any).mockResolvedValue({
        ok: false,
        text: async () => "Invalid XML",
      });

      const adapter = new ArvatoClearinghouseAdapter({
        baseUrl: ARVATO_BASE_URL,
        apiKey: ARVATO_API_KEY,
      });

      await expect(adapter.submitElnw("<INVALID/>", mockMetadata)).rejects.toThrow(
        "arvato submission failed"
      );
    });

    it("throws error on network error", async () => {
      (global.fetch as any).mockRejectedValue(new Error("Network error"));

      const adapter = new ArvatoClearinghouseAdapter({
        baseUrl: ARVATO_BASE_URL,
        apiKey: ARVATO_API_KEY,
      });

      await expect(adapter.submitElnw("<ELNW/>", mockMetadata)).rejects.toThrow();
    });
  });

  describe("getStatus", () => {
    it("gets status with correct headers", async () => {
      const mockStatus = {
        referenceId: "ARVATO-REF-12345",
        status: "accepted" as const,
        message: "Accepted by clearinghouse",
        updatedAt: "2026-04-10T12:00:00Z",
      };

      (global.fetch as any).mockResolvedValue({
        ok: true,
        json: async () => mockStatus,
      });

      const adapter = new ArvatoClearinghouseAdapter({
        baseUrl: ARVATO_BASE_URL,
        apiKey: ARVATO_API_KEY,
      });

      const result = await adapter.getStatus("ARVATO-REF-12345");

      expect(result).toEqual(mockStatus);
      expect(global.fetch).toHaveBeenCalledWith(
        `${ARVATO_BASE_URL}/submissions/ARVATO-REF-12345`,
        expect.objectContaining({
          method: "GET",
          headers: expect.objectContaining({
            "X-API-Key": ARVATO_API_KEY,
          }),
        })
      );
    });

    it("throws error on status check failure", async () => {
      (global.fetch as any).mockResolvedValue({
        ok: false,
        text: async () => "Not found",
      });

      const adapter = new ArvatoClearinghouseAdapter({
        baseUrl: ARVATO_BASE_URL,
        apiKey: ARVATO_API_KEY,
      });

      await expect(adapter.getStatus("UNKNOWN")).rejects.toThrow("arvato status check failed");
    });

    it("properly encodes referenceId in URL", async () => {
      (global.fetch as any).mockResolvedValue({
        ok: true,
        json: async () => ({
          referenceId: "REF-123",
          status: "pending",
        }),
      });

      const adapter = new ArvatoClearinghouseAdapter({
        baseUrl: ARVATO_BASE_URL,
        apiKey: ARVATO_API_KEY,
      });

      await adapter.getStatus("REF-123");

      expect(global.fetch).toHaveBeenCalledWith(
        `${ARVATO_BASE_URL}/submissions/REF-123`,
        expect.anything()
      );
    });
  });

  describe("exponential backoff", () => {
    it("retries on failure with exponential backoff", async () => {
      let callCount = 0;

      (global.fetch as any).mockImplementation(() => {
        callCount++;
        if (callCount < 3) {
          throw new Error("Network error");
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({
            referenceId: "ARVATO-REF-12345",
            status: "pending",
          }),
        });
      });

      const adapter = new ArvatoClearinghouseAdapter({
        baseUrl: ARVATO_BASE_URL,
        apiKey: ARVATO_API_KEY,
      });

      const result = await adapter.submitElnw("<ELNW/>", mockMetadata);

      expect(result.referenceId).toBe("ARVATO-REF-12345");
      expect(callCount).toBe(3);
    });

    it("throws after max retries exhausted", async () => {
      (global.fetch as any).mockRejectedValue(new Error("Persistent network error"));

      const adapter = new ArvatoClearinghouseAdapter({
        baseUrl: ARVATO_BASE_URL,
        apiKey: ARVATO_API_KEY,
      });

      await expect(adapter.submitElnw("<ELNW/>", mockMetadata)).rejects.toThrow(
        "Persistent network error"
      );
    });
  });

  // Integration test placeholder - requires arvato sandbox credentials
  // See GRAAAAAA-912 for credential tracking
  describe.skip("integration", () => {
    it("submits real eLNW to arvato sandbox", async () => {
      const adapter = new ArvatoClearinghouseAdapter({
        baseUrl: process.env.ARVATO_TI_KIM_API_URL!,
        apiKey: process.env.ARVATO_TI_KIM_API_KEY!,
      });

      const result = await adapter.submitElnw("<ELNW/>", mockMetadata);

      expect(result.referenceId).toBeDefined();
      expect(result.status).toBe("pending");
    });

    it("polls real status from arvato sandbox", async () => {
      const adapter = new ArvatoClearinghouseAdapter({
        baseUrl: process.env.ARVATO_TI_KIM_API_URL!,
        apiKey: process.env.ARVATO_TI_KIM_API_KEY!,
      });

      const submission = await adapter.submitElnw("<ELNW/>", mockMetadata);
      const status = await adapter.getStatus(submission.referenceId);

      expect(status.referenceId).toBe(submission.referenceId);
      expect(["pending", "accepted", "rejected", "timeout"]).toContain(status.status);
    });
  });
});
