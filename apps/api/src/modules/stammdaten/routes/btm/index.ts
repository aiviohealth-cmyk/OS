import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { NarcoticService } from "../../services/narcotic-service.js";
import { generateBtmTagesnachweisPdf } from "../../../documentation/services/btm-pdf-export.js";

const createPrescriptionSchema = z.object({
  hkpVerordnungId: z.string().uuid(),
  praeparatName: z.string(),
  wirkstoff: z.string(),
  menge: z.string().or(z.number()),
  einheit: z.string(),
  dosierung: z.string(),
  gueltigAb: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format"),
  gueltigBis: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format"),
  apothekenId: z.string().optional(),
});

const createAdministrationSchema = z.object({
  prescriptionId: z.string().uuid(),
  praeparatName: z.string(),
  wirkstoff: z.string(),
  menge: z.string().or(z.number()),
  einheit: z.string(),
  zeitpunkt: z.string().regex(/^\d{4}-\d{2}-\d{T}\d{2}:\d{2}/, "Invalid datetime format"),
  notizen: z.string().optional(),
});

export function registerBtmRoutes(fastify: any) {
  fastify.post(
    "/api/v1/clients/:clientId/btm-prescriptions",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create BtM prescription for a client (from HKP)",
        tags: ["Stammdaten", "BTM"],
        params: {
          type: "object",
          properties: { clientId: { type: "string" } },
          required: ["clientId"],
        },
        body: {
          type: "object",
          properties: {
            hkpVerordnungId: { type: "string", format: "uuid" },
            praeparatName: { type: "string" },
            wirkstoff: { type: "string" },
            menge: { type: ["number", "string"] },
            einheit: { type: "string" },
            dosierung: { type: "string" },
            gueltigAb: { type: "string" },
            gueltigBis: { type: "string" },
            apothekenId: { type: "string" },
          },
          required: [
            "hkpVerordnungId",
            "praeparatName",
            "wirkstoff",
            "menge",
            "einheit",
            "dosierung",
            "gueltigAb",
            "gueltigBis",
          ],
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const { clientId } = request.params as { clientId: string };

      try {
        const body = createPrescriptionSchema.parse(request.body);
        const service = new NarcoticService(tenantId);
        const prescription = await service.createPrescription({
          patientId: clientId,
          hkpVerordnungId: body.hkpVerordnungId,
          praeparatName: body.praeparatName,
          wirkstoff: body.wirkstoff,
          menge: body.menge.toString(),
          einheit: body.einheit,
          dosierung: body.dosierung,
          gueltigAb: new Date(body.gueltigAb),
          gueltigBis: new Date(body.gueltigBis),
          apothekenId: body.apothekenId,
        });
        return reply.code(201).send({ data: prescription });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: { code: "VALIDATION_ERROR", message: error.message },
          });
        }
        return reply.code(400).send({
          error: {
            code: "CREATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to create",
          },
        });
      }
    }
  );

  fastify.get(
    "/api/v1/clients/:clientId/btm-prescriptions",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List BtM prescriptions for a client",
        tags: ["Stammdaten", "BTM"],
        params: {
          type: "object",
          properties: { clientId: { type: "string" } },
          required: ["clientId"],
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const { clientId } = request.params as { clientId: string };
      const service = new NarcoticService(tenantId);
      const prescriptions = await service.findPrescriptionsByPatientId(clientId);
      return reply.code(200).send({ data: prescriptions });
    }
  );

  fastify.post(
    "/api/v1/clients/:clientId/btm-administrations",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Document BtM administration for a client",
        tags: ["Stammdaten", "BTM"],
        params: {
          type: "object",
          properties: { clientId: { type: "string" } },
          required: ["clientId"],
        },
        body: {
          type: "object",
          properties: {
            prescriptionId: { type: "string", format: "uuid" },
            praeparatName: { type: "string" },
            wirkstoff: { type: "string" },
            menge: { type: ["number", "string"] },
            einheit: { type: "string" },
            zeitpunkt: { type: "string" },
            notizen: { type: "string" },
          },
          required: [
            "prescriptionId",
            "praeparatName",
            "wirkstoff",
            "menge",
            "einheit",
            "zeitpunkt",
          ],
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const userId = (request.user as any).userId;
      const { clientId } = request.params as { clientId: string };

      try {
        const body = createAdministrationSchema.parse(request.body);
        const service = new NarcoticService(tenantId);

        const pflegekraftSignatur = "2FA-verified";

        const administration = await service.createAdministration({
          patientId: clientId,
          prescriptionId: body.prescriptionId,
          praeparatName: body.praeparatName,
          wirkstoff: body.wirkstoff,
          menge: body.menge.toString(),
          einheit: body.einheit,
          zeitpunkt: new Date(body.zeitpunkt),
          pflegekraftId: userId,
          pflegekraftSignatur,
          notizen: body.notizen,
        });
        return reply.code(201).send({ data: administration });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: { code: "VALIDATION_ERROR", message: error.message },
          });
        }
        if (error.message === "No active prescription for this administration") {
          return reply.code(400).send({
            error: { code: "INVALID_PRESCRIPTION", message: error.message },
          });
        }
        return reply.code(400).send({
          error: {
            code: "CREATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to create",
          },
        });
      }
    }
  );

  fastify.get(
    "/api/v1/clients/:clientId/btm-administrations",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List BtM administrations for a client",
        tags: ["Stammdaten", "BTM"],
        params: {
          type: "object",
          properties: { clientId: { type: "string" } },
          required: ["clientId"],
        },
        querystring: {
          type: "object",
          properties: {
            date: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const { clientId } = request.params as { clientId: string };
      const { date } = request.query as { date?: string };
      const service = new NarcoticService(tenantId);

      if (date === "today") {
        const administrations = await service.findTodayAdministrations(clientId);
        return reply.code(200).send({ data: administrations });
      }

      const administrations = await service.findAdministrationsByPatientId(clientId);
      return reply.code(200).send({ data: administrations });
    }
  );

  fastify.get(
    "/api/v1/clients/:clientId/btm-tagesnachweis.pdf",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get BtM daily report PDF",
        tags: ["Stammdaten", "BTM"],
        params: {
          type: "object",
          properties: { clientId: { type: "string" } },
          required: ["clientId"],
        },
        querystring: {
          type: "object",
          properties: {
            date: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const { clientId } = request.params as { clientId: string };
      const { date } = request.query as { date?: string };

      const reportDate = date ? new Date(date) : new Date();

      try {
        const pdfBuffer = await generateBtmTagesnachweisPdf(clientId, tenantId, reportDate);

        reply.header("Content-Type", "application/pdf");
        reply.header(
          "Content-Disposition",
          `attachment; filename="btm-tagesnachweis-${clientId}-${reportDate.toISOString().split("T")[0]}.pdf"`
        );
        return reply.code(200).send(pdfBuffer);
      } catch (error) {
        return reply.code(500).send({
          error: {
            code: "PDF_GENERATION_ERROR",
            message: error instanceof Error ? error.message : "Failed to generate PDF",
          },
        });
      }
    }
  );
}
