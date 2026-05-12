import { z } from "zod";

export const ChatMessageSchema = z.object({
  message: z.string().min(1).max(2000),
  sender: z.enum(["user", "agent"]),
  timestamp: z.string().datetime().optional(),
});

export const ChatSessionSchema = z.object({
  sessionId: z.string().uuid(),
  messages: z.array(ChatMessageSchema).max(100),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  status: z.enum(["active", "closed", "archived"]),
});

export const CreateChatDto = ChatMessageSchema.pick({ message: true });

export const ChatResponseSchema = z.object({
  response: z.string(),
  sessionId: z.string().uuid(),
  timestamp: z.string().datetime(),
});
