// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { LeistungsnachweisService } from "../services/leistungsnachweise.js";
import { PdfGeneratorService } from "../services/pdf-generator.js";

const generateLnSchema = z.object({
  pflegevertragId: z.string().uuid(),
  staffId: z.string().uuid(),
  serviceDate: z.string().date(),
  visitId: z.string().uuid().optional(),
  items: z
    .array(
      z.object({
        pflegevertragLeistungId: z.string().uuid().optional(),
        leistungskomplexId: z.string().uuid().optional(),
        description: z.string().min(1),
        quantity: z.number().int().positive().default(1),
        performedAt: z.string().datetime(),
      }),
    )
    .min(1),
});

const signSchema = z.object({
  signerName: z.string().min(1),
  signerRole: z.enum(["patient", "guardian", "staff", "supervisor"]),
  signatureData: z.string().min(1),
});

export async function leistungsnachweiseRoutes(fastify: FastifyInstance) {
  // GET /v1/kv/service-records
  fastify.get(
    "/v1/kv/service-records",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { patientId, staffId, dateFrom, dateTo, status, limit, offset } =
        request.query as Record<string, string>;

      const svc = new LeistungsnachweisService(tenantId);
      const results = await svc.list({
        patientId,
        staffId,
        dateFrom,
        dateTo,
        status,
        limit: Number(limit) || 50,
        offset: Number(offset) || 0,
      });
      return reply.send(results);
    },
  );

  // POST /v1/kv/service-records/generate
  fastify.post(
    "/v1/kv/service-records/generate",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const data = generateLnSchema.parse(request.body);
        const svc = new LeistungsnachweisService(tenantId);
        const ln = await svc.generate(data);
        return reply.status(201).send(ln);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // GET /v1/kv/service-records/:id
  fastify.get(
    "/v1/kv/service-records/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };
      const svc = new LeistungsnachweisService(tenantId);
      const ln = await svc.getWithItems(id);
      if (!ln) return reply.status(404).send({ error: "Not found" });
      return reply.send(ln);
    },
  );

  // POST /v1/kv/service-records/:id/sign
  fastify.post(
    "/v1/kv/service-records/:id/sign",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { id } = request.params as { id: string };
        const data = signSchema.parse(request.body);
        const svc = new LeistungsnachweisService(tenantId);
        const result = await svc.sign(id, data, request.ip);
        return reply.send(result);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // GET /v1/kv/service-records/:id/pdf
  fastify.get(
    "/v1/kv/service-records/:id/pdf",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };
      const lnSvc = new LeistungsnachweisService(tenantId);
      const ln = await lnSvc.getWithItems(id);
      if (!ln) return reply.status(404).send({ error: "Not found" });

      const pdfSvc = new PdfGeneratorService(tenantId);
      const buffer = await pdfSvc.generateLeistungsnachweisPdf(ln);

      reply.header("Content-Type", "application/pdf");
      reply.header(
        "Content-Disposition",
        `attachment; filename="LN-${id}.pdf"`,
      );
      return reply.send(buffer);
    },
  );
}
