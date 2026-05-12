import { randomUUID } from "node:crypto";
import type { z } from "zod";
import type { ChatResponseSchema, CreateChatDto } from "./chat.schema.js";

type CreateChatInput = z.infer<typeof CreateChatDto>;
type ChatResponse = z.infer<typeof ChatResponseSchema>;

export class SupportChatService {
  private sessions = new Map<string, { messages: any[]; updatedAt: string; status: string }>();

  getChatHistory(sessionId: string): any[] {
    const session = this.sessions.get(sessionId);
    return session ? session.messages : [];
  }

  async processMessage(sessionId: string | null, dto: CreateChatInput): Promise<ChatResponse> {
    const now = new Date().toISOString();
    const id = sessionId || randomUUID();

    let session = this.sessions.get(id);

    if (!session) {
      session = {
        messages: [],
        updatedAt: now,
        status: "active",
      };
      this.sessions.set(id, session);
    }

    if (session.status === "closed") {
      throw new Error("Session closed");
    }

    session.messages.push({
      ...dto,
      sender: "user" as const,
      timestamp: now,
    });

    // Mock AI response
    const response = this.generateResponse(dto.message);

    session.messages.push({
      message: response,
      sender: "agent" as const,
      timestamp: now,
    });

    session.updatedAt = now;

    return {
      response,
      sessionId: id,
      timestamp: now,
    };
  }

  private generateResponse(message: string): string {
    // Simple keyword-based responses
    const lowerMsg = message.toLowerCase();

    if (lowerMsg.includes("hallo") || lowerMsg.includes("hello")) {
      return "Hallo! Wie kann ich Ihnen helfen?";
    }

    if (lowerMsg.includes("problem") || lowerMsg.includes("issue")) {
      return "Ich verstehe, dass Sie ein Problem haben. Bitte beschreiben Sie es mir genauer, damit ich Ihnen helfen kann.";
    }

    if (lowerMsg.includes("danke") || lowerMsg.includes("thank")) {
      return "Gerne! Wenn Sie weitere Fragen haben, stehe ich Ihnen zur Verfügung.";
    }

    return "Vielen Dank für Ihre Nachricht. Ich habe Ihre Anfrage erhalten und werde sie bearbeiten. Für dringende Anliegen kontaktieren Sie bitte direkt unseren Support unter support@aivio.health.";
  }
}
