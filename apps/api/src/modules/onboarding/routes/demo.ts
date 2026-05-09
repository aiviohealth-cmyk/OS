import type { FastifyRequest, FastifyReply } from "fastify";
import { provisionDemoTenant } from "../services/demo-provision.service.js";
import { getOnboardingSession } from "../services/onboarding.service.js";

interface OnboardingTokenPayload {
  sub: string;
  jti: string;
  purpose: string;
}

export async function registerDemoRoutes(fastify: any) {
  fastify.post(
    "/api/onboarding/demo/provision",
    {
      schema: {
        description:
          "Provision a demo tenant after Stage 1. Requires onboardingToken in Authorization header.",
        tags: ["Onboarding"],
        body: { type: "object" },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const authHeader = request.headers.authorization;
        if (!authHeader?.startsWith("Bearer ")) {
          return reply
            .code(401)
            .send({
              error: {
                code: "MISSING_TOKEN",
                message: "onboardingToken required",
              },
            });
        }

        const token = authHeader.slice(7);
        let payload: OnboardingTokenPayload;
        try {
          payload = (fastify as any).jwt.verify(
            token,
          ) as OnboardingTokenPayload;
        } catch {
          return reply
            .code(401)
            .send({
              error: {
                code: "INVALID_TOKEN",
                message: "Token invalid or expired",
              },
            });
        }

        if (payload.purpose !== "onboarding_session") {
          return reply
            .code(401)
            .send({
              error: {
                code: "WRONG_TOKEN_PURPOSE",
                message: "Not an onboarding token",
              },
            });
        }

        // Verify JTI matches the stored session (replay protection)
        const session = await getOnboardingSession(payload.sub);
        if (!session || session.tokenJti !== payload.jti) {
          return reply
            .code(401)
            .send({
              error: { code: "TOKEN_REVOKED", message: "Token mismatch" },
            });
        }

        const result = await provisionDemoTenant(payload.sub);

        return reply.code(201).send({ data: result });
      } catch (error) {
        const msg =
          error instanceof Error ? error.message : "Provisioning failed";
        if (msg === "Session already provisioned") {
          return reply
            .code(409)
            .send({ error: { code: "ALREADY_PROVISIONED", message: msg } });
        }
        if (msg === "Session expired") {
          return reply
            .code(410)
            .send({ error: { code: "SESSION_EXPIRED", message: msg } });
        }
        return reply
          .code(400)
          .send({ error: { code: "PROVISION_ERROR", message: msg } });
      }
    },
  );
}
