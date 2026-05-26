import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { HkpVerordnungService } from "../services/hkp-verordnungen.js";

const createHkpVerordnungSchema = z.object({
  arztId: z.string().optional(),
  verordnungsdatum: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format"),
  icd10Codes: z.array(z.string()).optional().default([]),
  laufzeitVon: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format"),
  laufzeitBis: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format"),
  leistungsart: z.string(),
  genehmigungStatus: z.enum(["ausstehend", "genehmigt", "abgelehnt"]).optional(),
  genehmigungDatum: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format")
    .optional(),
  notizen: z.string().optional(),
});

const updateHkpVerordnungSchema = createHkpVerordnungSchema.partial();

export function registerHkpVerordnungenRoutes(fastify: any) {
  fastify.get(
    "/api/v1/stammdaten/patients/:patientId/hkp-verordnungen",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List HKP-Verordnungen for a patient",
        tags: ["Stammdaten", "HKP-Verordnungen"],
        params: {
          type: "object",
          properties: { patientId: { type: "string" } },
          required: ["patientId"],
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const { patientId } = request.params as { patientId: string };
      const service = new HkpVerordnungService(tenantId);
      const verordnungen = await service.findByPatientId(patientId);
      return reply.code(200).send({ data: verordnungen });
    }
  );

  fastify.post(
    "/api/v1/stammdaten/patients/:patientId/hkp-verordnungen",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create HKP-Verordnung for a patient",
        tags: ["Stammdaten", "HKP-Verordnungen"],
        params: {
          type: "object",
          properties: { patientId: { type: "string" } },
          required: ["patientId"],
        },
        body: {
          type: "object",
          properties: {
            arztId: { type: "string" },
            verordnungsdatum: { type: "string" },
            icd10Codes: { type: "array", items: { type: "string" } },
            laufzeitVon: { type: "string" },
            laufzeitBis: { type: "string" },
            leistungsart: { type: "string" },
            genehmigungStatus: {
              type: "string",
              enum: ["ausstehend", "genehmigt", "abgelehnt"],
            },
            genehmigungDatum: { type: "string" },
            notizen: { type: "string" },
          },
          required: ["verordnungsdatum", "laufzeitVon", "laufzeitBis", "leistungsart"],
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const { patientId } = request.params as { patientId: string };

      try {
        const body = createHkpVerordnungSchema.parse(request.body);
        const service = new HkpVerordnungService(tenantId);
        const verordnung = await service.create({
          patientId,
          arztId: body.arztId,
          verordnungsdatum: body.verordnungsdatum,
          icd10Codes: body.icd10Codes,
          laufzeitVon: body.laufzeitVon,
          laufzeitBis: body.laufzeitBis,
          leistungsart: body.leistungsart,
          genehmigungStatus: body.genehmigungStatus || "ausstehend",
          genehmigungDatum: body.genehmigungDatum,
          notizen: body.notizen,
        });
        return reply.code(201).send({ data: verordnung });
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
    "/api/v1/stammdaten/patients/:patientId/hkp-verordnungen/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get single HKP-Verordnung",
        tags: ["Stammdaten", "HKP-Verordnungen"],
        params: {
          type: "object",
          properties: { patientId: { type: "string" }, id: { type: "string" } },
          required: ["patientId", "id"],
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const { id } = request.params as { id: string };
      const service = new HkpVerordnungService(tenantId);
      const verordnung = await service.findById(id);
      if (!verordnung) {
        return reply.code(404).send({
          error: { code: "NOT_FOUND", message: "HKP-Verordnung not found" },
        });
      }
      return reply.code(200).send({ data: verordnung });
    }
  );

  fastify.patch(
    "/api/v1/stammdaten/patients/:patientId/hkp-verordnungen/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update HKP-Verordnung",
        tags: ["Stammdaten", "HKP-Verordnungen"],
        params: {
          type: "object",
          properties: { patientId: { type: "string" }, id: { type: "string" } },
          required: ["patientId", "id"],
        },
        body: {
          type: "object",
          properties: {
            arztId: { type: "string" },
            verordnungsdatum: { type: "string" },
            icd10Codes: { type: "array", items: { type: "string" } },
            laufzeitVon: { type: "string" },
            laufzeitBis: { type: "string" },
            leistungsart: { type: "string" },
            genehmigungStatus: {
              type: "string",
              enum: ["ausstehend", "genehmigt", "abgelehnt"],
            },
            genehmigungDatum: { type: "string" },
            notizen: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId;
      const { id } = request.params as { id: string };

      try {
        const body = updateHkpVerordnungSchema.parse(request.body);
        const service = new HkpVerordnungService(tenantId);
        const verordnung = await service.update(id, body);
        return reply.code(200).send({ data: verordnung });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: { code: "VALIDATION_ERROR", message: error.message },
          });
        }
        return reply.code(400).send({
          error: {
            code: "UPDATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to update",
          },
        });
      }
    }
  );
}
