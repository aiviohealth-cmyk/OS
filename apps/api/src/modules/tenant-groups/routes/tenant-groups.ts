// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { tenantGroupsService } from "../services/tenant-groups.js";

export async function tenantGroupsRoutes(fastify: FastifyInstance) {
  // GET /v1/tenant-groups — list groups for current user
  fastify.get("/v1/tenant-groups", {
    onRequest: [fastify.authenticate],
    schema: {
      description: "List tenant groups for the authenticated user",
      tags: ["TenantGroups"],
      response: {
        200: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              name: { type: "string" },
              holdingName: { type: "string", nullable: true },
              holdingAddress: { type: "object", nullable: true },
              roles: { type: "array", items: { type: "string" } },
              createdAt: { type: "string" },
              updatedAt: { type: "string" },
            },
          },
        },
      },
    },
    handler: async (request, reply) => {
      const userId = request.user?.id;
      if (!userId) return reply.status(401).send({ error: "Unauthorized" });
      const groups = await tenantGroupsService.listForUser(userId);
      return reply.send(groups);
    },
  });

  // POST /v1/tenant-groups — create group (requires admin role)
  fastify.post("/v1/tenant-groups", {
    onRequest: [fastify.authenticate],
    schema: {
      description: "Create a new tenant group",
      tags: ["TenantGroups"],
      body: {
        type: "object",
        required: ["name"],
        properties: {
          name: { type: "string", minLength: 1, maxLength: 255 },
          holdingName: { type: "string", maxLength: 255 },
          holdingAddress: { type: "object" },
        },
      },
    },
    handler: async (request, reply) => {
      const user = request.user;
      if (!user) return reply.status(401).send({ error: "Unauthorized" });
      if (!["admin"].includes(user.role)) {
        return reply.status(403).send({ error: "Requires admin role" });
      }
      const body = request.body as {
        name: string;
        holdingName?: string;
        holdingAddress?: Record<string, unknown>;
      };
      const group = await tenantGroupsService.create(body);
      return reply.status(201).send(group);
    },
  });

  // PATCH /v1/tenant-groups/:id — update group name/address (requires group_admin role)
  fastify.patch<{ Params: { id: string } }>("/v1/tenant-groups/:id", {
    onRequest: [fastify.authenticate],
    schema: {
      description: "Update tenant group name and holding address",
      tags: ["TenantGroups"],
      params: {
        type: "object",
        properties: { id: { type: "string" } },
      },
      body: {
        type: "object",
        properties: {
          name: { type: "string", minLength: 1, maxLength: 255 },
          holdingName: { type: "string", maxLength: 255 },
          holdingAddress: { type: "object" },
        },
      },
    },
    handler: async (request, reply) => {
      const user = request.user;
      if (!user) return reply.status(401).send({ error: "Unauthorized" });

      const membership = await tenantGroupsService.getUserMembership(
        user.id,
        request.params.id,
      );
      if (
        !membership ||
        !membership.roles.some((r) => ["group_admin", "admin"].includes(r))
      ) {
        return reply.status(403).send({ error: "Requires group_admin role" });
      }

      const body = request.body as {
        name?: string;
        holdingName?: string;
        holdingAddress?: Record<string, unknown>;
      };
      const group = await tenantGroupsService.update(request.params.id, body);
      if (!group) return reply.status(404).send({ error: "Group not found" });
      return reply.send(group);
    },
  });

  // POST /v1/tenant-groups/:id/tenants — add tenant to group
  fastify.post<{ Params: { id: string } }>("/v1/tenant-groups/:id/tenants", {
    onRequest: [fastify.authenticate],
    schema: {
      description: "Add a tenant to a group",
      tags: ["TenantGroups"],
      params: {
        type: "object",
        properties: { id: { type: "string" } },
      },
      body: {
        type: "object",
        required: ["tenantId"],
        properties: { tenantId: { type: "string" } },
      },
    },
    handler: async (request, reply) => {
      const user = request.user;
      if (!user) return reply.status(401).send({ error: "Unauthorized" });
      if (!["admin"].includes(user.role)) {
        return reply.status(403).send({ error: "Requires admin role" });
      }
      const { tenantId } = request.body as { tenantId: string };
      const tenant = await tenantGroupsService.addTenant(
        request.params.id,
        tenantId,
      );
      if (!tenant) return reply.status(404).send({ error: "Tenant not found" });
      return reply.send(tenant);
    },
  });

  // DELETE /v1/tenant-groups/:id/tenants/:tenantId — remove tenant from group
  fastify.delete<{ Params: { id: string; tenantId: string } }>(
    "/v1/tenant-groups/:id/tenants/:tenantId",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Remove a tenant from a group",
        tags: ["TenantGroups"],
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
            tenantId: { type: "string" },
          },
        },
      },
      handler: async (request, reply) => {
        const user = request.user;
        if (!user) return reply.status(401).send({ error: "Unauthorized" });
        if (!["admin"].includes(user.role)) {
          return reply.status(403).send({ error: "Requires admin role" });
        }
        const tenant = await tenantGroupsService.removeTenant(
          request.params.id,
          request.params.tenantId,
        );
        if (!tenant)
          return reply.status(404).send({ error: "Tenant not found in group" });
        return reply.send({ success: true });
      },
    },
  );

  // GET /v1/tenant-groups/:id/tenants — list tenants in group
  fastify.get<{ Params: { id: string } }>("/v1/tenant-groups/:id/tenants", {
    onRequest: [fastify.authenticate],
    schema: {
      description: "List tenants in a group",
      tags: ["TenantGroups"],
      params: {
        type: "object",
        properties: { id: { type: "string" } },
      },
    },
    handler: async (request, reply) => {
      const user = request.user;
      if (!user) return reply.status(401).send({ error: "Unauthorized" });

      const membership = await tenantGroupsService.getUserMembership(
        user.id,
        request.params.id,
      );
      if (!membership)
        return reply.status(403).send({ error: "Not a group member" });

      const tenants = await tenantGroupsService.listTenants(request.params.id);
      return reply.send(tenants);
    },
  });
}
