import type { FastifyRequest, FastifyReply } from "fastify";
import { PatientTransferService, PatientTransferError } from "../services/patient-transfer.js";
import { OrgAccessError } from "../../../lib/org-access-policy.js";

export async function registerPatientTransferRoutes(fastify: any) {
  fastify.post(
    "/api/v1/patients/:patientId/transfer-mandant",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Transfer a patient to a different Mandant within the same Holding",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          required: ["patientId"],
          properties: {
            patientId: { type: "string" },
          },
        },
        body: {
          type: "object",
          required: ["targetMandantId"],
          properties: {
            targetMandantId: { type: "string" },
            reason: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { patientId } = request.params as { patientId: string };
      const { targetMandantId, reason } = request.body as {
        targetMandantId: string;
        reason?: string;
      };
      const user = request.user as { id: string; tenantId: string };

      const service = new PatientTransferService();
      try {
        const result = await service.transfer({
          patientId,
          targetMandantId,
          reason,
          requestingUserId: user.id,
          sourceTenantId: user.tenantId as any,
        });

        return reply.code(200).send({ data: result });
      } catch (error) {
        if (error instanceof OrgAccessError) {
          return reply.code(403).send({
            error: { code: "ORG_ACCESS_DENIED", message: error.message },
          });
        }
        if (error instanceof PatientTransferError) {
          return reply.code(error.statusCode).send({
            error: { code: error.code, message: error.message },
          });
        }
        return reply.code(500).send({
          error: {
            code: "TRANSFER_FAILED",
            message: error instanceof Error ? error.message : "Transfer failed",
          },
        });
      }
    }
  );
}
