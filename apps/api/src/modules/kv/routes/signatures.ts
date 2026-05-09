// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { SignaturesService } from "../services/signatures.js";

const createSignatureSchema = z.object({
  documentType: z.enum(["estimate", "pflegevertrag", "leistungsnachweis"]),
  documentId: z.string().uuid(),
  signerName: z.string().min(1),
  signerRole: z.enum(["patient", "guardian", "staff", "supervisor"]),
  signatureData: z.string().min(1),
});

export async function signaturesRoutes(fastify: FastifyInstance) {
  // POST /v1/kv/signatures
  fastify.post(
    "/v1/kv/signatures",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const data = createSignatureSchema.parse(request.body);
        const svc = new SignaturesService(tenantId);
        const signature = await svc.create(
          data,
          request.user.userId,
          request.ip,
        );
        return reply.status(201).send(signature);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // GET /v1/kv/signatures/:documentType/:documentId
  fastify.get(
    "/v1/kv/signatures/:documentType/:documentId",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { documentType, documentId } = request.params as {
        documentType: string;
        documentId: string;
      };

      const svc = new SignaturesService(tenantId);
      const signatures = await svc.listForDocument(documentType, documentId);
      return reply.send(signatures);
    },
  );
}
