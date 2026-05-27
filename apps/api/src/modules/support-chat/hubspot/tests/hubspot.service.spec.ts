import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HubspotService } from "../hubspot.service";

describe("HubspotService", () => {
  let service: HubspotService;
  const originalEnv = process.env.HUBSPOT_PRIVATE_TOKEN;

  beforeEach(() => {
    service = new HubspotService();
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    process.env.HUBSPOT_PRIVATE_TOKEN = originalEnv;
    vi.unstubAllGlobals();
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  it("should create a ticket with correct payload", async () => {
    const token = "test-token";
    const subject = "Test Subject";
    const body = "Test Body";
    process.env.HUBSPOT_PRIVATE_TOKEN = token;

    const mockData = { id: "123", createdAt: "2023-01-01" };
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => mockData,
    } as Response);

    const result = await service.createTicket(subject, body);

    expect(fetch).toHaveBeenCalledWith(
      "https://api.hubapi.com/crm/v3/objects/tickets",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: `Bearer ${token}`,
        }),
        body: JSON.stringify({
          properties: { subject, content: body },
        }),
      })
    );
    expect(result).toEqual({ id: "123", createdAt: "2023-01-01" });
  });

  it("should include pipeline info when contact email is provided", async () => {
    process.env.HUBSPOT_PRIVATE_TOKEN = "test-token";
    const mockData = { id: "123", createdAt: "2023-01-01" };
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => mockData,
    } as Response);

    await service.createTicket("subject", "body", "test@example.com");

    expect(fetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        body: JSON.stringify({
          properties: {
            subject: "subject",
            content: "body",
            hs_pipeline: "0",
            hs_pipeline_stage: "1",
          },
        }),
      })
    );
  });

  it("should throw error if token is not configured", async () => {
    process.env.HUBSPOT_PRIVATE_TOKEN = "";
    await expect(service.createTicket("subject", "body")).rejects.toThrow(
      "HUBSPOT_PRIVATE_TOKEN not configured"
    );
  });

  it("should rethrow errors from HTTP client", async () => {
    process.env.HUBSPOT_PRIVATE_TOKEN = "test-token";
    vi.mocked(fetch).mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => "API Error",
    } as Response);

    await expect(service.createTicket("subject", "body")).rejects.toThrow("HTTP 500");
  });
});
