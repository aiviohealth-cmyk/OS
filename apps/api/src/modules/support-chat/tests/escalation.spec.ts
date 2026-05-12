import type { FastifyInstance } from "fastify";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { SupportChatService } from "../chat.service";
import { PiiScrubberService } from "../pii-scrubber/pii-scrubber.service";
import { HubspotService } from "../hubspot/hubspot.service";
import { chatRoutes } from "../chat.routes";

vi.mock("../chat.service");
vi.mock("../pii-scrubber/pii-scrubber.service");
vi.mock("../hubspot/hubspot.service");

describe("Support Chat Escalation", () => {
  let fastify: FastifyInstance;
  let supportChatService: SupportChatService;
  let piiScrubberService: PiiScrubberService;
  let hubspotService: HubspotService;

  beforeEach(async () => {
    vi.clearAllMocks();

    fastify = {
      post: vi.fn(),
      log: { error: vi.fn() },
    } as any;

    supportChatService = new (SupportChatService as any)();
    piiScrubberService = new (PiiScrubberService as any)();
    hubspotService = new (HubspotService as any)();

    (SupportChatService as any).mockImplementation(() => supportChatService);
    (PiiScrubberService as any).mockImplementation(() => piiScrubberService);
    (HubspotService as any).mockImplementation(() => hubspotService);

    await chatRoutes(fastify);
  });

  it("should register POST /api/v1/support/chat endpoint", () => {
    expect(fastify.post).toHaveBeenCalledWith(
      "/api/v1/support/chat",
      expect.objectContaining({
        schema: expect.objectContaining({
          body: expect.any(Object),
          response: expect.any(Object),
        }),
      }),
      expect.any(Function)
    );
  });

  it("should escalate to HubSpot when user requests human support", async () => {
    const reply = { status: vi.fn().mockReturnThis(), send: vi.fn() };
    const request = {
      body: { message: "Bitte human support kontaktieren" },
      headers: { "x-session-id": "session-123" },
    };

    const chatHistory = [
      { sender: "user", message: "Problem mit Rezept" },
      { sender: "agent", message: "Kann Ihnen helfen?" },
      { sender: "user", message: "Bitte human support kontaktieren" },
    ];

    (supportChatService.processMessage as ReturnType<typeof vi.fn>).mockResolvedValue({
      response: "Eskalation wird veranlasst",
      sessionId: "session-123",
      timestamp: "2023-01-01",
    });

    (supportChatService.getChatHistory as ReturnType<typeof vi.fn>).mockReturnValue(chatHistory);
    (piiScrubberService.scrub as ReturnType<typeof vi.fn>).mockImplementation(
      (text: string) => `[REDACTED:${text}]`
    );
    (hubspotService.createTicket as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: "ticket-123",
      createdAt: "2023-01-01",
    });

    const handler = (fastify.post as ReturnType<typeof vi.fn>).mock.calls[0][2];
    await handler(request, reply);

    expect(supportChatService.getChatHistory).toHaveBeenCalledWith("session-123");
    expect(piiScrubberService.scrub).toHaveBeenCalledWith("Problem mit Rezept");
    expect(piiScrubberService.scrub).toHaveBeenCalledWith("Kann Ihnen helfen?");
    expect(piiScrubberService.scrub).toHaveBeenCalledWith("Bitte human support kontaktieren");
    expect(hubspotService.createTicket).toHaveBeenCalledWith(
      "Support Escalation from Chat",
      expect.stringContaining("[REDACTED:Problem mit Rezept]"),
      undefined
    );
    expect(reply.send).toHaveBeenCalledWith({
      response: "Eskalation wird veranlasst",
      sessionId: "session-123",
      timestamp: "2023-01-01",
    });
  });

  it("should not escalate for regular messages", async () => {
    const reply = { status: vi.fn().mockReturnThis(), send: vi.fn() };
    const request = {
      body: { message: "Hallo, wie geht es Ihnen?" },
      headers: { "x-session-id": "session-123" },
    };

    (supportChatService.processMessage as ReturnType<typeof vi.fn>).mockResolvedValue({
      response: "Hallo! Wie kann ich Ihnen helfen?",
      sessionId: "session-123",
      timestamp: "2023-01-01",
    });

    const handler = (fastify.post as ReturnType<typeof vi.fn>).mock.calls[0][2];
    await handler(request, reply);

    expect(hubspotService.createTicket).not.toHaveBeenCalled();
    expect(reply.send).toHaveBeenCalledWith({
      response: "Hallo! Wie kann ich Ihnen helfen?",
      sessionId: "session-123",
      timestamp: "2023-01-01",
    });
  });
});
