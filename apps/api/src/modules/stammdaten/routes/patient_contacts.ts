import type { FastifyRequest, FastifyReply } from "fastify";
import { PatientContactsService } from "../services/patient_contacts.js";
import {
  PatientContactCreateSchema,
  PatientContactUpdateSchema,
  PaginationSchema,
} from "../../../schemas/stammdaten.js";
import { EventsService, EventTypes } from "../../events/index.js";

const eventsSvc = new EventsService();

export async function registerPatientContactRoutes(fastify: any) {
  // GET /api/v1/patients/:patientId/contacts - List patient contacts
  fastify.get(
    "/api/v1/patients/:patientId/contacts",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List patient contacts",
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
        const { page = 1, limit = 50 } = request.query as { page?: number; limit?: number };

        const service = new PatientContactsService(tenantId);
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
            message: error instanceof Error ? error.message : "Failed to list patient contacts",
          },
        });
      }
    }
  );

  // POST /api/v1/patients/:patientId/contacts - Create patient contact
  fastify.post(
    "/api/v1/patients/:patientId/contacts",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create a new patient contact",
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
        const data = PatientContactCreateSchema.parse({
          ...(request.body as Record<string, unknown>),
          patientId,
        });

        const service = new PatientContactsService(tenantId);
        const contact = await service.create({
          firstName: data.firstName ?? "",
          lastName: data.lastName ?? "",
          relationship: data.relationship ?? "other",
          patientId,
          phone: data.phone,
          email: data.email,
          isPrimary: data.isPrimary ?? false,
          notes: data.notes,
          street: data.street,
          postalCode: data.postalCode,
          city: data.city,
          isEmergencyContact: data.isEmergencyContact ?? false,
          isLegalGuardian: data.isLegalGuardian ?? false,
          hasPowerOfAttorney: data.hasPowerOfAttorney ?? false,
          isBillingRecipient: data.isBillingRecipient ?? false,
          consentGivenAt: data.consentGivenAt ? new Date(data.consentGivenAt) : undefined,
        });

        eventsSvc
          .track({
            eventType: EventTypes.STAMMDATEN_PATIENT_CONTACT_CREATED,
            tenantId,
            userId: (request.user as any).sub,
            source: "server",
            properties: { patientId, contactId: contact?.id },
          })
          .catch(() => {});

        return reply.code(201).send({
          data: contact,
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
            message: error instanceof Error ? error.message : "Failed to create patient contact",
          },
        });
      }
    }
  );

  // GET /api/v1/patients/:patientId/contacts/:id - Get patient contact by ID
  fastify.get(
    "/api/v1/patients/:patientId/contacts/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get patient contact details",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: {
            patientId: { type: "string" },
            id: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId, id } = request.params as { patientId: string; id: string };

        const service = new PatientContactsService(tenantId);
        const contact = await service.findById(id);

        if (!contact || contact.patientId !== patientId) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Patient contact not found",
            },
          });
        }

        return reply.code(200).send({
          data: contact,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "GET_ERROR",
            message: error instanceof Error ? error.message : "Failed to get patient contact",
          },
        });
      }
    }
  );

  // PATCH /api/v1/patients/:patientId/contacts/:id - Update patient contact
  fastify.patch(
    "/api/v1/patients/:patientId/contacts/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update patient contact",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: {
            patientId: { type: "string" },
            id: { type: "string" },
          },
        },
        body: { type: "object" },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId, id } = request.params as { patientId: string; id: string };
        const data = PatientContactUpdateSchema.parse(request.body);

        const service = new PatientContactsService(tenantId);
        const contact = await service.update(id, {
          firstName: data.firstName,
          lastName: data.lastName,
          relationship: data.relationship,
          phone: data.phone,
          email: data.email,
          isPrimary: data.isPrimary,
          notes: data.notes,
          street: data.street,
          postalCode: data.postalCode,
          city: data.city,
          isEmergencyContact: data.isEmergencyContact,
          isLegalGuardian: data.isLegalGuardian,
          hasPowerOfAttorney: data.hasPowerOfAttorney,
          isBillingRecipient: data.isBillingRecipient,
          consentGivenAt: data.consentGivenAt ? new Date(data.consentGivenAt) : undefined,
        });

        if (!contact || contact.patientId !== patientId) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Patient contact not found",
            },
          });
        }

        eventsSvc
          .track({
            eventType: EventTypes.STAMMDATEN_PATIENT_CONTACT_UPDATED,
            tenantId,
            userId: (request.user as any).sub,
            source: "server",
            properties: { patientId, contactId: id },
          })
          .catch(() => {});

        return reply.code(200).send({
          data: contact,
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
            message: error instanceof Error ? error.message : "Failed to update patient contact",
          },
        });
      }
    }
  );

  // DELETE /api/v1/patients/:patientId/contacts/:id - Delete patient contact
  fastify.delete(
    "/api/v1/patients/:patientId/contacts/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Delete patient contact",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: {
            patientId: { type: "string" },
            id: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId, id } = request.params as { patientId: string; id: string };

        const service = new PatientContactsService(tenantId);
        await service.delete(id);

        eventsSvc
          .track({
            eventType: EventTypes.STAMMDATEN_PATIENT_CONTACT_DELETED,
            tenantId,
            userId: (request.user as any).sub,
            source: "server",
            properties: { patientId, contactId: id },
          })
          .catch(() => {});

        return reply.code(204).send();
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "DELETE_ERROR",
            message: error instanceof Error ? error.message : "Failed to delete patient contact",
          },
        });
      }
    }
  );
}
