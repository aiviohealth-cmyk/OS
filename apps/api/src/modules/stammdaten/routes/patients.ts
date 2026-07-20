import type { FastifyReply, FastifyRequest } from "fastify";
import { db, eq, patients } from "@orai/db";
import {
  PaginationSchema,
  PatientCreateSchema,
  PatientFilterSchema,
  PatientUpdateSchema,
} from "../../../schemas/stammdaten.js";
import { OrgAccessError, assertTenantAccess } from "../../../lib/org-access-policy.js";
import { EventTypes, EventsService } from "../../events/index.js";
import { CareInterruptionsService } from "../services/care-interruptions.js";
import { HkpStatusService } from "../services/patients/hkp-status.service.js";
import { PatientsService } from "../services/patients.js";

const eventsSvc = new EventsService();

export async function registerPatientRoutes(fastify: any) {
  // GET /api/v1/stammdaten/patients/:id/hkp-status - Get HKP status for patient
  fastify.get(
    "/api/v1/stammdaten/patients/:id/hkp-status",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get current HKP status for a patient",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const service = new HkpStatusService(tenantId);
        const status = await service.getHkpStatus(id);

        return reply.code(200).send({ data: status });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "HKP_STATUS_ERROR",
            message: error instanceof Error ? error.message : "Failed to get HKP status",
          },
        });
      }
    }
  );

  // GET /api/v1/patients - List patients
  fastify.get(
    "/api/v1/patients",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List patients",
        tags: ["Stammdaten"],
        querystring: {
          type: "object",
          properties: {
            page: { type: "number", default: 1 },
            limit: { type: "number", default: 50 },
            search: { type: "string" },
            status: { type: "string" },
            pflegeGrad: { type: "string" },
            kostentraegerId: { type: "string" },
            excludeInterrupted: { type: "boolean", default: false },
            subTenantId: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const params = PaginationSchema.merge(PatientFilterSchema).parse(request.query);
        const query = request.query as Record<string, unknown>;
        const excludeInterrupted =
          query.excludeInterrupted === true || query.excludeInterrupted === "true";

        const service = new PatientsService(tenantId);
        let result = await service.list(params.page, params.limit, {
          search: params.search,
          status: params.status,
          pflegeGrad: params.pflegeGrad,
          kostentraegerId: params.kostentraegerId,
          subTenantId: params.subTenantId,
        });

        if (excludeInterrupted) {
          const interruptionService = new CareInterruptionsService(tenantId);
          const patientsWithActiveInterruption = new Set<string>();

          for (const patient of result.data) {
            const activeInterruption = await interruptionService.getActiveInterruption(patient.id);
            if (activeInterruption) {
              patientsWithActiveInterruption.add(patient.id);
            }
          }

          result = {
            ...result,
            data: result.data.filter((p) => !patientsWithActiveInterruption.has(p.id)),
          };
        }

        return reply.code(200).send({
          data: result.data,
          meta: {
            page: params.page,
            limit: params.limit,
            total: result.total,
          },
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "LIST_ERROR",
            message: error instanceof Error ? error.message : "Failed to list patients",
          },
        });
      }
    }
  );

  // POST /api/v1/patients - Create patient
  fastify.post(
    "/api/v1/patients",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create a new patient",
        tags: ["Stammdaten"],
        body: { type: "object" },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const data = PatientCreateSchema.parse(request.body);

        const service = new PatientsService(tenantId);
        const patient = await service.create(data);

        // Fire-and-forget: never block the response on event tracking
        eventsSvc
          .track({
            eventType: EventTypes.STAMMDATEN_PATIENT_CREATED,
            tenantId,
            userId: (request.user as any).sub,
            source: "server",
            properties: { patientId: patient?.id },
          })
          .catch(() => {});

        return reply.code(201).send({
          data: patient,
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
            message: error instanceof Error ? error.message : "Failed to create patient",
          },
        });
      }
    }
  );

  // GET /api/v1/patients/:id - Get patient by ID
  fastify.get(
    "/api/v1/patients/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get patient details",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const userId = (request.user as any).sub;
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const service = new PatientsService(tenantId);
        const patient = await service.findById(id);

        if (!patient) {
          // Check cross-tenant existence to return 403 instead of 404 for sibling-tenant access
          const [crossTenant] = await db
            .select({ tenantId: patients.tenantId })
            .from(patients)
            .where(eq(patients.id, id))
            .limit(1);

          if (crossTenant) {
            await assertTenantAccess(userId, crossTenant.tenantId);
          }

          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Patient not found",
            },
          });
        }

        return reply.code(200).send({
          data: patient,
        });
      } catch (error) {
        if (error instanceof OrgAccessError) {
          return reply.code(403).send({
            error: { code: error.code, message: error.message },
          });
        }
        return reply.code(400).send({
          error: {
            code: "GET_ERROR",
            message: error instanceof Error ? error.message : "Failed to get patient",
          },
        });
      }
    }
  );

  // PATCH /api/v1/patients/:id - Update patient
  fastify.patch(
    "/api/v1/patients/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update patient",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        body: { type: "object" },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const data = PatientUpdateSchema.parse(request.body);

        const service = new PatientsService(tenantId);
        const patient = await service.update(id, data);

        if (!patient) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Patient not found",
            },
          });
        }

        eventsSvc
          .track({
            eventType: EventTypes.STAMMDATEN_PATIENT_UPDATED,
            tenantId,
            userId: (request.user as any).sub,
            source: "server",
            properties: { patientId: id },
          })
          .catch(() => {});

        return reply.code(200).send({
          data: patient,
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
            code: "UPDATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to update patient",
          },
        });
      }
    }
  );

  // DELETE /api/v1/patients/:id - Soft delete patient
  fastify.delete(
    "/api/v1/patients/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Delete patient (soft delete)",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };

        const service = new PatientsService(tenantId);
        await service.softDelete(id);

        eventsSvc
          .track({
            eventType: EventTypes.STAMMDATEN_PATIENT_DELETED,
            tenantId,
            userId: (request.user as any).sub,
            source: "server",
            properties: { patientId: id },
          })
          .catch(() => {});

        return reply.code(204).send();
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "DELETE_ERROR",
            message: error instanceof Error ? error.message : "Failed to delete patient",
          },
        });
      }
    }
  );
}
