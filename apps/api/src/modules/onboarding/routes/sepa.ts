import type { FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import {
  createSepaSetupIntent,
  confirmSepaMandate,
} from "../services/sepa.service.js";
import { provisionProductionTenant } from "../services/production-provision.service.js";
import { getOnboardingSession } from "../services/onboarding.service.js";

interface OnboardingTokenPayload {
  sub: string;
  jti: string;
  purpose: string;
}

function verifyOnboardingToken(
  fastify: any,
  authHeader: string | undefined,
): OnboardingTokenPayload {
  if (!authHeader?.startsWith("Bearer ")) {
    throw Object.assign(new Error("onboardingToken required"), {
      statusCode: 401,
      code: "MISSING_TOKEN",
    });
  }
  try {
    const payload = fastify.jwt.verify(
      authHeader.slice(7),
    ) as OnboardingTokenPayload;
    if (payload.purpose !== "onboarding_session") {
      throw Object.assign(new Error("Not an onboarding token"), {
        statusCode: 401,
        code: "WRONG_TOKEN_PURPOSE",
      });
    }
    return payload;
  } catch (err: any) {
    if (err.code) throw err;
    throw Object.assign(new Error("Token invalid or expired"), {
      statusCode: 401,
      code: "INVALID_TOKEN",
    });
  }
}

const ConfirmBodySchema = z.object({
  setupIntentId: z.string().min(1),
});

export async function registerSepaRoutes(fastify: any) {
  // ─── POST /api/onboarding/sepa/setup-intent ────────────────────────────────
  // Creates a Stripe SetupIntent for SEPA Direct Debit.
  // Returns clientSecret for Stripe Elements.
  fastify.post(
    "/api/onboarding/sepa/setup-intent",
    {
      schema: {
        description:
          "Create a Stripe SetupIntent for SEPA Direct Debit. Requires onboardingToken in Authorization header.",
        tags: ["Onboarding"],
        body: { type: "object" },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      let payload: OnboardingTokenPayload;
      try {
        payload = verifyOnboardingToken(fastify, request.headers.authorization);
      } catch (err: any) {
        return reply
          .code(err.statusCode ?? 401)
          .send({ error: { code: err.code, message: err.message } });
      }

      const session = await getOnboardingSession(payload.sub);
      if (!session || session.tokenJti !== payload.jti) {
        return reply
          .code(401)
          .send({
            error: { code: "TOKEN_REVOKED", message: "Token mismatch" },
          });
      }

      try {
        const result = await createSepaSetupIntent(payload.sub);
        return reply.code(201).send({ data: result });
      } catch (error) {
        const msg =
          error instanceof Error
            ? error.message
            : "Setup intent creation failed";
        const statusCode =
          msg === "Session expired"
            ? 410
            : msg.includes("already initiated") || msg === "Already provisioned"
              ? 409
              : 400;
        return reply
          .code(statusCode)
          .send({ error: { code: "SEPA_SETUP_ERROR", message: msg } });
      }
    },
  );

  // ─── POST /api/onboarding/sepa/confirm ────────────────────────────────────
  // Confirms a completed SEPA mandate (after Stripe Elements succeeds client-side).
  // Triggers production-tenant provisioning async.
  // Returns productionTenantToken (access JWT for the new production tenant).
  fastify.post(
    "/api/onboarding/sepa/confirm",
    {
      schema: {
        description:
          "Confirm SEPA mandate and trigger production-tenant provisioning. Returns productionTenantToken.",
        tags: ["Onboarding"],
        body: { type: "object" },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      let payload: OnboardingTokenPayload;
      try {
        payload = verifyOnboardingToken(fastify, request.headers.authorization);
      } catch (err: any) {
        return reply
          .code(err.statusCode ?? 401)
          .send({ error: { code: err.code, message: err.message } });
      }

      const session = await getOnboardingSession(payload.sub);
      if (!session || session.tokenJti !== payload.jti) {
        return reply
          .code(401)
          .send({
            error: { code: "TOKEN_REVOKED", message: "Token mismatch" },
          });
      }

      const parsed = ConfirmBodySchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(422).send({
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.errors[0]?.message,
          },
        });
      }

      try {
        // 1. Verify mandate with Stripe
        await confirmSepaMandate(parsed.data.setupIntentId);

        // 2. Provision production tenant
        const provision = await provisionProductionTenant(payload.sub);

        // 3. Issue a full access token for the new production tenant
        const productionTenantToken = (fastify as any).jwt.sign(
          {
            id: provision.userId,
            email: provision.adminEmail,
            tenantId: provision.tenantId,
            role: "admin",
          },
          { expiresIn: "1h" },
        );

        return reply.code(201).send({
          data: {
            productionTenantToken,
            tenantId: provision.tenantId,
            adminEmail: provision.adminEmail,
            adminPassword: provision.adminPassword,
          },
        });
      } catch (error) {
        const msg =
          error instanceof Error ? error.message : "Confirmation failed";
        const statusCode =
          msg === "SetupIntent not succeeded: requires_payment_method"
            ? 402
            : msg.startsWith("SetupIntent not succeeded")
              ? 422
              : msg === "Already provisioned"
                ? 409
                : 400;
        return reply
          .code(statusCode)
          .send({ error: { code: "SEPA_CONFIRM_ERROR", message: msg } });
      }
    },
  );
}
