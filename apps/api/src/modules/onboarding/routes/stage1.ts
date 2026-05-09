import type { FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import type { Stage1Input } from "../services/onboarding.service.js";
import { createStage1Session } from "../services/onboarding.service.js";

const Stage1BodySchema = z.object({
  name: z.string().min(2).max(255),
  address: z.string().min(5).max(500),
  phone: z.string().max(50).optional(),
  placeId: z.string().max(300).optional(),
  email: z.string().email().max(255),
});

export async function registerStage1Routes(fastify: any) {
  fastify.post(
    "/api/onboarding/stage1",
    {
      schema: {
        description:
          "Create a pending company record (Stage 1). Returns an onboardingToken (JWT, 24h TTL).",
        tags: ["Onboarding"],
        body: { type: "object" },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const parsed = Stage1BodySchema.parse(request.body);
        const input: Stage1Input = {
          name: parsed.name,
          address: parsed.address,
          phone: parsed.phone,
          placeId: parsed.placeId,
          email: parsed.email,
        };

        const result = await createStage1Session(input, (payload, opts) =>
          (fastify as any).jwt.sign(payload, opts),
        );

        return reply.code(201).send({ data: result });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: {
              code: "VALIDATION_ERROR",
              message: error.errors[0]?.message,
            },
          });
        }
        return reply.code(400).send({
          error: {
            code: "STAGE1_ERROR",
            message: error instanceof Error ? error.message : "Stage 1 failed",
          },
        });
      }
    },
  );
}
