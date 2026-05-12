import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { CreateChatDto, ChatResponseSchema } from "./chat.schema.js";
import { SupportChatService } from "./chat.service.js";
import { PiiScrubberService } from "./pii-scrubber/pii-scrubber.service.js";
import { HubspotService } from "./hubspot/hubspot.service.js";

async function chatRoutes(fastify: FastifyInstance) {
  const service = new SupportChatService();
  const piiScrubber = new PiiScrubberService();
  const hubspot = new HubspotService();

  fastify.post(
    "/api/v1/support/chat",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: CreateChatDto,
        response: {
          200: ChatResponseSchema,
          500: z.object({ error: z.string() }),
        },
      },
    },
    async (request, reply) => {
      try {
        const { message } = request.body as { message: string };
        const sessionId = request.headers["x-session-id"] as string;

        const result = await service.processMessage(sessionId, { message });

        // Check if user wants to escalate
        const lowerMessage = message.toLowerCase();
        const wantsEscalation =
          lowerMessage.includes("support kontaktieren") ||
          lowerMessage.includes("human support") ||
          lowerMessage.includes("mitarbeiter sprechen") ||
          lowerMessage.includes("mitarbeiter verbinden");

        if (wantsEscalation) {
          // Scrub PII from chat history
          const chatHistory = service.getChatHistory(sessionId);
          const scrubbedHistory = chatHistory.map((msg) => ({
            ...msg,
            message: piiScrubber.scrub(msg.message),
          }));

          // Create HubSpot ticket
          await hubspot.createTicket(
            "Support Escalation from Chat",
            `Escalated chat history:\n${scrubbedHistory.map((m) => `\n[${m.sender}] ${m.message}`).join("")}`,
            undefined // No contact email - user didn't provide consent
          );
        }

        reply.status(200).send(result);
      } catch (error) {
        fastify.log.error(error);
        reply.status(500).send({ error: "Internal server error" });
      }
    }
  );
}

export { chatRoutes };
