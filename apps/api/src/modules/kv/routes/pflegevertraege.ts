// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { db, eq } from "@orai/db";
import { pflegevertraege as pflegevertraegeTable } from "@orai/db";
import { AnnexPdfService } from "../services/annex-pdf.js";
import { PdfGeneratorService } from "../services/pdf-generator.js";
import { PflegevertragService } from "../services/pflegevertraege.js";
import { OrgAccessError, assertTenantAccess } from "../../../lib/org-access-policy.js";

const createContractSchema = z.object({
  validFrom: z.string().date(),
  validTo: z.string().date().optional(),
  careGoals: z.string().optional(),
  specialRequirements: z.string().optional(),
  paymentTerms: z.string().optional(),
});

const signSchema = z.object({
  signerName: z.string().min(1),
  signerRole: z.enum(["patient", "guardian", "staff", "supervisor"]),
  signatureData: z.string().min(1),
});

export async function pflegevertraegeRoutes(fastify: FastifyInstance) {
  // POST /v1/kv/estimates/:estimateId/contract — generate Pflegevertrag from accepted KV
  fastify.post(
    "/v1/kv/estimates/:estimateId/contract",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { estimateId } = request.params as { estimateId: string };
        const data = createContractSchema.parse(request.body);
        const svc = new PflegevertragService(tenantId);
        const contract = await svc.createFromEstimate(estimateId, data);
        return reply.status(201).send(contract);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // GET /v1/kv/contracts
  fastify.get("/v1/kv/contracts", { onRequest: [fastify.authenticate] }, async (request, reply) => {
    const tenantId = request.user?.tenantId;
    if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

    const { patientId, status, limit, offset } = request.query as Record<string, string>;
    const svc = new PflegevertragService(tenantId);
    const results = await svc.list({
      patientId,
      status,
      limit: Number(limit) || 50,
      offset: Number(offset) || 0,
    });
    return reply.send(results);
  });

  // GET /v1/kv/contracts/:id
  fastify.get(
    "/v1/kv/contracts/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      try {
        const userId = request.user?.sub;
        const tenantId = request.user?.tenantId;
        if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

        const { id } = request.params as { id: string };
        const svc = new PflegevertragService(tenantId);
        const contract = await svc.getWithLeistungen(id);
        if (!contract) {
          // Check cross-tenant existence to return 403 instead of 404 for sibling-tenant access
          const [crossTenant] = await db
            .select({ tenantId: pflegevertraegeTable.tenantId })
            .from(pflegevertraegeTable)
            .where(eq(pflegevertraegeTable.id, id))
            .limit(1);

          if (crossTenant) {
            await assertTenantAccess(userId, crossTenant.tenantId);
          }
          return reply.status(404).send({ error: "Not found" });
        }
        return reply.send(contract);
      } catch (error) {
        if (error instanceof OrgAccessError) {
          return reply.status(403).send({ error: { code: error.code, message: error.message } });
        }
        throw error;
      }
    }
  );

  // PATCH /v1/kv/contracts/:id
  fastify.patch(
    "/v1/kv/contracts/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { id } = request.params as { id: string };
        const data = createContractSchema.partial().parse(request.body);
        const svc = new PflegevertragService(tenantId);
        const updated = await svc.update(id, data);
        if (!updated) return reply.status(404).send({ error: "Not found" });
        return reply.send(updated);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // POST /v1/kv/contracts/:id/sign
  fastify.post(
    "/v1/kv/contracts/:id/sign",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { id } = request.params as { id: string };
        const data = signSchema.parse(request.body);
        const svc = new PflegevertragService(tenantId);
        const result = await svc.sign(id, data, request.ip);
        return reply.send(result);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // POST /v1/kv/contracts/:id/generate-tours
  fastify.post(
    "/v1/kv/contracts/:id/generate-tours",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };
      const svc = new PflegevertragService(tenantId);
      const result = await svc.generateTours(id);
      return reply.send(result);
    }
  );

  // GET /v1/kv/contracts/:id/pdf — contract PDF with all 4 DSGVO annexes appended
  fastify.get(
    "/v1/kv/contracts/:id/pdf",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };
      const contractSvc = new PflegevertragService(tenantId);
      const contract = await contractSvc.getWithLeistungen(id);
      if (!contract) return reply.status(404).send({ error: "Not found" });

      const annexSvc = new AnnexPdfService(tenantId);
      const [branding, patientInfo] = await Promise.all([
        annexSvc.getTenantBranding(),
        annexSvc.getPatientInfo(contract.patientId),
      ]);

      const patient = patientInfo ?? {
        firstName: "[Vorname]",
        lastName: "[Nachname]",
        dateOfBirth: "[Geburtsdatum]",
        adresse: "[Adresse]",
      };

      const annexesContent = annexSvc.buildAllAnnexesContent(branding, patient);

      const pdfSvc = new PdfGeneratorService(tenantId);
      const buffer = await pdfSvc.generatePflegevertragPdf(contract, annexesContent);

      reply.header("Content-Type", "application/pdf");
      reply.header(
        "Content-Disposition",
        `attachment; filename="Pflegevertrag-${contract.contractNumber}.pdf"`
      );
      return reply.send(buffer);
    }
  );

  // GET /v1/kv/contracts/:id/annexes/pdf — standalone DSGVO annexes PDF (A, B, C, D)
  fastify.get(
    "/v1/kv/contracts/:id/annexes/pdf",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };
      const contractSvc = new PflegevertragService(tenantId);
      const contract = await contractSvc.getWithLeistungen(id);
      if (!contract) return reply.status(404).send({ error: "Not found" });

      const annexSvc = new AnnexPdfService(tenantId);
      const buffer = await annexSvc.generateAnnexesPdf(contract.patientId);

      reply.header("Content-Type", "application/pdf");
      reply.header(
        "Content-Disposition",
        `attachment; filename="DSGVO-Anhaenge-${contract.contractNumber}.pdf"`
      );
      return reply.send(buffer);
    }
  );
}
