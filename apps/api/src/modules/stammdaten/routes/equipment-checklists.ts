import type { FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { EquipmentChecklistService } from "../services/equipment-checklists.js";
import { EquipmentChecklistUpdateSchema, EquipmentTypeEnum } from "../../../schemas/stammdaten.js";
import { PatientsService } from "../services/patients.js";

const GetEquipmentChecklistParamsSchema = z.object({
  id: z.string().uuid(),
});

const PatchEquipmentChecklistBodySchema = z.object({
  items: z.array(EquipmentChecklistUpdateSchema).min(1),
});

export async function registerEquipmentChecklistRoutes(fastify: any) {
  // GET /api/v1/clients/:id/equipment-checklist - Get equipment checklist for a client
  fastify.get(
    "/api/v1/clients/:id/equipment-checklist",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get equipment checklist for a client",
        tags: ["Stammdaten", "Equipment"],
        params: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              data: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    equipmentType: { type: "string" },
                    status: { type: "string", enum: ["present", "applied", "missing"] },
                    notes: { type: "string" },
                  },
                },
              },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = GetEquipmentChecklistParamsSchema.parse(request.params);

        // Verify client exists
        const patientService = new PatientsService(tenantId);
        const patient = await patientService.findById(id);
        if (!patient) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Client not found",
            },
          });
        }

        const service = new EquipmentChecklistService(tenantId);
        const checklist = await service.getChecklist(id);

        return reply.code(200).send({
          data: checklist,
        });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(400).send({
            error: {
              code: "VALIDATION_ERROR",
              message: error.errors[0]?.message || "Invalid parameters",
            },
          });
        }
        return reply.code(400).send({
          error: {
            code: "GET_ERROR",
            message: error instanceof Error ? error.message : "Failed to get equipment checklist",
          },
        });
      }
    }
  );

  // PATCH /api/v1/clients/:id/equipment-checklist - Update equipment checklist items
  fastify.patch(
    "/api/v1/clients/:id/equipment-checklist",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update equipment checklist items for a client",
        tags: ["Stammdaten", "Equipment"],
        params: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
          },
        },
        body: {
          type: "object",
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  equipmentType: { type: "string", enum: Object.values(EquipmentTypeEnum.enum) },
                  status: { type: "string", enum: ["present", "applied", "missing"] },
                  notes: { type: "string" },
                },
              },
            },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              data: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    equipmentType: { type: "string" },
                    status: { type: "string" },
                    notes: { type: "string" },
                  },
                },
              },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = GetEquipmentChecklistParamsSchema.parse(request.params);
        const { items } = PatchEquipmentChecklistBodySchema.parse(request.body);

        // Verify client exists
        const patientService = new PatientsService(tenantId);
        const patient = await patientService.findById(id);
        if (!patient) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Client not found",
            },
          });
        }

        const service = new EquipmentChecklistService(tenantId);
        const updatedItems = await service.updateItems(id, items);

        return reply.code(200).send({
          data: updatedItems,
        });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(400).send({
            error: {
              code: "VALIDATION_ERROR",
              message: error.errors[0]?.message || "Invalid request",
            },
          });
        }
        return reply.code(400).send({
          error: {
            code: "UPDATE_ERROR",
            message:
              error instanceof Error ? error.message : "Failed to update equipment checklist",
          },
        });
      }
    }
  );
}
