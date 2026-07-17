import type { FastifyReply, FastifyRequest } from "fastify";
import { eq } from "drizzle-orm";
import { db } from "@orai/db";
import { staff as staffTable } from "@orai/db";
import { StaffCreateSchema, StaffUpdateSchema } from "../../../schemas/stammdaten.js";
import { StaffService } from "../services/staff.js";
import { OrgAccessError, assertTenantAccess } from "../../../../lib/org-access-policy.js";

export async function registerStaffRoutes(fastify: any) {
  // GET /api/v1/staff - List staff
  fastify.get(
    "/api/v1/staff",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List staff members",
        tags: ["Stammdaten"],
        querystring: {
          type: "object",
          properties: {
            page: { type: "number", default: 1 },
            limit: { type: "number", default: 50 },
            search: { type: "string" },
            status: { type: "string" },
            employmentType: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const userRole = (request.user as any).role;
        const { page = 1, limit = 50, search, status, employmentType } = request.query as any;

        const service = new StaffService(tenantId);
        const result = await service.list(
          page,
          limit,
          {
            search,
            status,
            employmentType,
          },
          userRole
        );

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
            message: error instanceof Error ? error.message : "Failed to list staff",
          },
        });
      }
    }
  );

  // POST /api/v1/staff - Create staff
  fastify.post(
    "/api/v1/staff",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create a new staff member",
        tags: ["Stammdaten"],
        body: { type: "object" },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const data = StaffCreateSchema.parse(request.body);

        const service = new StaffService(tenantId);
        const staffMember = await service.create(data);

        return reply.code(201).send({
          data: staffMember,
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
            message: error instanceof Error ? error.message : "Failed to create staff member",
          },
        });
      }
    }
  );

  // GET /api/v1/staff/:id - Get staff by ID
  fastify.get(
    "/api/v1/staff/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get staff member details",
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
        const userRole = (request.user as any).role;
        const { id } = request.params as { id: string };

        const service = new StaffService(tenantId);
        const staffMember = await service.findById(id, userRole);

        if (!staffMember) {
          // Check cross-tenant existence to return 403 instead of 404 for sibling-tenant access
          const [crossTenant] = await db
            .select({ tenantId: staffTable.tenantId })
            .from(staffTable)
            .where(eq(staffTable.id, id))
            .limit(1);

          if (crossTenant) {
            await assertTenantAccess(userId, crossTenant.tenantId);
          }

          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Staff member not found",
            },
          });
        }

        return reply.code(200).send({
          data: staffMember,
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
            message: error instanceof Error ? error.message : "Failed to get staff member",
          },
        });
      }
    }
  );

  // PATCH /api/v1/staff/:id - Update staff
  fastify.patch(
    "/api/v1/staff/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update staff member",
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
        const data = StaffUpdateSchema.parse(request.body);

        const service = new StaffService(tenantId);
        const staffMember = await service.update(id, data);

        if (!staffMember) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Staff member not found",
            },
          });
        }

        return reply.code(200).send({
          data: staffMember,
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
            message: error instanceof Error ? error.message : "Failed to update staff member",
          },
        });
      }
    }
  );

  // PUT /api/v1/staff/:id/availability - Update availability
  fastify.put(
    "/api/v1/staff/:id/availability",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update staff availability schedule",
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
        const { availability } = request.body as any;

        if (!availability) {
          return reply.code(422).send({
            error: {
              code: "VALIDATION_ERROR",
              message: "Availability is required",
            },
          });
        }

        const service = new StaffService(tenantId);
        const staffMember = await service.updateAvailability(id, availability);

        if (!staffMember) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Staff member not found",
            },
          });
        }

        return reply.code(200).send({
          data: staffMember,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "UPDATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to update availability",
          },
        });
      }
    }
  );

  // DELETE /api/v1/staff/:id - Soft delete staff
  fastify.delete(
    "/api/v1/staff/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Delete staff member (soft delete)",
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

        const service = new StaffService(tenantId);
        await service.softDelete(id);

        return reply.code(204).send();
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "DELETE_ERROR",
            message: error instanceof Error ? error.message : "Failed to delete staff member",
          },
        });
      }
    }
  );
}
