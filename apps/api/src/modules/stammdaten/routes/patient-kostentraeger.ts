import type { FastifyReply, FastifyRequest } from "fastify";
import { EventTypes, EventsService } from "../../events/index.js";
import { PatientKostentraegerService } from "../services/patient-kostentraeger.js";

const eventsSvc = new EventsService();

export async function registerPatientKostentraegerRoutes(fastify: any) {
  fastify.get(
    "/api/v1/patients/:patientId/kostentraeger",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List patient kostentraeger assignments",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: { patientId: { type: "string" } },
        },
        querystring: {
          type: "object",
          properties: {
            page: { type: "number", default: 1 },
            limit: { type: "number", default: 50 },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };
        const { page = 1, limit = 50 } = request.query as {
          page?: number;
          limit?: number;
        };

        const service = new PatientKostentraegerService(tenantId);
        const result = await service.listByPatient(patientId, page, limit);

        return reply.code(200).send({
          data: result.data,
          meta: {
            page,
            limit,
            total: result.total,
          },
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "LIST_ERROR",
            message:
              error instanceof Error ? error.message : "Failed to list patient kostentraeger",
          },
        });
      }
    }
  );

  fastify.post(
    "/api/v1/patients/:patientId/kostentraeger",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create patient kostentraeger assignment",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: { patientId: { type: "string" } },
        },
        body: { type: "object" },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };
        const body = request.body as any;

        const service = new PatientKostentraegerService(tenantId);
        const assignment = await service.create({
          patientId,
          kostentraegerId: body.kostentraegerId,
          sgbType: body.sgbType,
          isPrimary: body.isPrimary ?? false,
          validFrom: body.validFrom,
          validTo: body.validTo,
          versichertenNummer: body.versichertenNummer,
          genehmigungsnummer: body.genehmigungsnummer,
        });

        eventsSvc
          .track({
            eventType: EventTypes.STAMMDATEN_PATIENT_KOSTRAENTRAEGER_CREATED,
            tenantId,
            userId: (request.user as any).sub,
            source: "server",
            properties: { patientId, kostentraegerId: body.kostentraegerId },
          })
          .catch(() => {});

        return reply.code(201).send({
          data: assignment,
        });
      } catch (error) {
        if (error instanceof Error && error.message.includes("validation")) {
          return reply.code(422).send({
            error: {
              code: "VALIDATION_ERROR",
              message: error.message,
            },
          });
        }
        return reply.code(400).send({
          error: {
            code: "CREATE_ERROR",
            message:
              error instanceof Error ? error.message : "Failed to create patient kostentraeger",
          },
        });
      }
    }
  );

  fastify.get(
    "/api/v1/patients/:patientId/kostentraeger/all",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get all patient kostentraeger assignments",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: { patientId: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };

        const service = new PatientKostentraegerService(tenantId);
        const assignments = await service.findByPatientId(patientId);

        return reply.code(200).send({
          data: assignments,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "GET_ERROR",
            message: error instanceof Error ? error.message : "Failed to get patient kostentraeger",
          },
        });
      }
    }
  );

  fastify.delete(
    "/api/v1/patients/:patientId/kostentraeger/:kostentraegerId",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Delete patient kostentraeger assignment",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: {
            patientId: { type: "string" },
            kostentraegerId: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId, kostentraegerId } = request.params as {
          patientId: string;
          kostentraegerId: string;
        };

        const service = new PatientKostentraegerService(tenantId);
        await service.deleteByPatientId(patientId, kostentraegerId);

        eventsSvc
          .track({
            eventType: EventTypes.STAMMDATEN_PATIENT_KOSTRAENTRAEGER_DELETED,
            tenantId,
            userId: (request.user as any).sub,
            source: "server",
            properties: { patientId, kostentraegerId },
          })
          .catch(() => {});

        return reply.code(204).send();
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "DELETE_ERROR",
            message:
              error instanceof Error ? error.message : "Failed to delete patient kostentraeger",
          },
        });
      }
    }
  );
}
