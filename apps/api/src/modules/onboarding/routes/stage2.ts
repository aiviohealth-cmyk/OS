import type { FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import {
  saveWizardProgress,
  completeOnboarding,
  getWizardStatus,
  resetWizard,
} from "../services/stage2-wizard.service.js";

// ─── Zod schemas ──────────────────────────────────────────────────────────────

const BankDetailsSchema = z.object({
  iban: z.string().min(15).max(34),
  bic: z.string().max(11).optional(),
  accountHolder: z.string().min(1).max(255),
  bankName: z.string().max(255).optional(),
});

const StaffMemberSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  role: z.string().min(1).max(100),
  email: z.string().email().optional(),
  phone: z.string().max(50).optional(),
});

const QmSettingsSchema = z.object({
  system: z.string().max(255).optional(),
  certificationStatus: z.enum(["none", "in_progress", "certified"]).optional(),
  lastAuditDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "ISO date required (YYYY-MM-DD)")
    .optional(),
  nextAuditDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "ISO date required (YYYY-MM-DD)")
    .optional(),
});

const Stage2PutBodySchema = z
  .object({
    hkpNumber: z.string().max(20).optional(),
    institutionskennzeichen: z.string().max(20).optional(),
    bankDetails: BankDetailsSchema.optional(),
    staff: z.array(StaffMemberSchema).max(100).optional(),
    qmSettings: QmSettingsSchema.optional(),
  })
  .refine(
    (d) =>
      d.hkpNumber !== undefined ||
      d.institutionskennzeichen !== undefined ||
      d.bankDetails !== undefined ||
      d.staff !== undefined ||
      d.qmSettings !== undefined,
    { message: "At least one field must be provided for a partial save." },
  );

const Stage2ResetBodySchema = z.object({
  confirmReset: z.literal(true, {
    errorMap: () => ({ message: "confirmReset must be true" }),
  }),
});

// ─── Helper ───────────────────────────────────────────────────────────────────

function sendServiceError(
  error: unknown,
  reply: FastifyReply,
  fallbackCode: string,
) {
  const err = error as any;
  if (err.code === "VALIDATION_ERROR") {
    return reply
      .code(422)
      .send({
        error: {
          code: "VALIDATION_ERROR",
          message: err.message,
          details: err.errors,
        },
      });
  }
  if (err.code === "WIZARD_NOT_STARTED") {
    return reply
      .code(404)
      .send({ error: { code: err.code, message: err.message } });
  }
  if (err.code === "WIZARD_INCOMPLETE") {
    return reply.code(422).send({
      error: {
        code: err.code,
        message: err.message,
        missingSteps: err.missingSteps,
      },
    });
  }
  if (err.code === "RESET_NOT_CONFIRMED") {
    return reply
      .code(400)
      .send({ error: { code: err.code, message: err.message } });
  }
  return reply.code(500).send({
    error: {
      code: fallbackCode,
      message: error instanceof Error ? error.message : "Fehler",
    },
  });
}

// ─── Route registration ───────────────────────────────────────────────────────

export async function registerStage2Routes(fastify: any) {
  // PUT /api/v1/companies/:id/onboarding/stage2
  fastify.put(
    "/api/v1/companies/:id/onboarding/stage2",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Speichert Wizard-Fortschritt (partial, idempotent). Mindestens ein Feld erforderlich.",
        tags: ["Onboarding"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
          required: ["id"],
        },
        body: { type: "object" },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId as string;
        const { id } = request.params as { id: string };

        if (id !== tenantId) {
          return reply
            .code(403)
            .send({
              error: { code: "FORBIDDEN", message: "Zugriff verweigert." },
            });
        }

        const parsed = Stage2PutBodySchema.parse(request.body);
        const { wizard } = await saveWizardProgress(tenantId, parsed as any);

        return reply.code(200).send({ data: wizard });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: {
              code: "VALIDATION_ERROR",
              message: error.errors[0]?.message,
            },
          });
        }
        return sendServiceError(error, reply, "STAGE2_SAVE_ERROR");
      }
    },
  );

  // GET /api/v1/companies/:id/onboarding/stage2/status
  fastify.get(
    "/api/v1/companies/:id/onboarding/stage2/status",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Gibt den aktuellen Completion-Status und befüllte Felder zurück.",
        tags: ["Onboarding"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
          required: ["id"],
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId as string;
        const { id } = request.params as { id: string };

        if (id !== tenantId) {
          return reply
            .code(403)
            .send({
              error: { code: "FORBIDDEN", message: "Zugriff verweigert." },
            });
        }

        const status = await getWizardStatus(tenantId);
        return reply.code(200).send({ data: status });
      } catch (error) {
        return reply.code(500).send({
          error: {
            code: "STAGE2_STATUS_ERROR",
            message: error instanceof Error ? error.message : "Fehler",
          },
        });
      }
    },
  );

  // POST /api/v1/companies/:id/onboarding/stage2/complete
  fastify.post(
    "/api/v1/companies/:id/onboarding/stage2/complete",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Markiert das Onboarding als abgeschlossen. Setzt company.onboardingCompletedAt.",
        tags: ["Onboarding"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
          required: ["id"],
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId as string;
        const { id } = request.params as { id: string };

        if (id !== tenantId) {
          return reply
            .code(403)
            .send({
              error: { code: "FORBIDDEN", message: "Zugriff verweigert." },
            });
        }

        const { completedAt } = await completeOnboarding(tenantId);
        return reply.code(200).send({ data: { completedAt } });
      } catch (error) {
        return sendServiceError(error, reply, "STAGE2_COMPLETE_ERROR");
      }
    },
  );

  // POST /api/v1/companies/:id/onboarding/stage2/reset
  fastify.post(
    "/api/v1/companies/:id/onboarding/stage2/reset",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Setzt den Stage-2-Wizard zurück. Erfordert confirmReset: true.",
        tags: ["Onboarding"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
          required: ["id"],
        },
        body: { type: "object" },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId as string;
        const { id } = request.params as { id: string };

        if (id !== tenantId) {
          return reply
            .code(403)
            .send({
              error: { code: "FORBIDDEN", message: "Zugriff verweigert." },
            });
        }

        const parsed = Stage2ResetBodySchema.parse(request.body);
        await resetWizard(tenantId, parsed.confirmReset);

        return reply.code(200).send({ data: { reset: true } });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: {
              code: "VALIDATION_ERROR",
              message: error.errors[0]?.message,
            },
          });
        }
        return sendServiceError(error, reply, "STAGE2_RESET_ERROR");
      }
    },
  );
}
