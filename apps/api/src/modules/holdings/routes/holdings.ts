// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { holdingsService } from "../services/holdings.js";

const IK_REGEX = /^[0-9]{9}$/;

export async function holdingsRoutes(fastify: FastifyInstance) {
  // GET /api/v1/holdings — list holdings for current user
  fastify.get("/api/v1/holdings", {
    onRequest: [fastify.authenticate],
    schema: {
      description: "List holdings for the authenticated user",
      tags: ["Holdings"],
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
      const groups = await holdingsService.listForUser(userId);
      return reply.send(groups);
    },
  });

  // POST /api/v1/holdings — create holding (requires admin role)
  fastify.post("/api/v1/holdings", {
    onRequest: [fastify.authenticate],
    schema: {
      description: "Create a new holding",
      tags: ["Holdings"],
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
      const group = await holdingsService.create(body);
      return reply.status(201).send(group);
    },
  });

  // PATCH /api/v1/holdings/:id — update holding name/address (requires holding_admin role)
  fastify.patch<{ Params: { id: string } }>("/api/v1/holdings/:id", {
    onRequest: [fastify.authenticate],
    schema: {
      description: "Update holding name and holding address",
      tags: ["Holdings"],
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

      const membership = await holdingsService.getUserMembership(user.id, request.params.id);
      if (!membership?.roles.some((r) => ["holding_admin", "admin"].includes(r))) {
        return reply.status(403).send({ error: "Requires holding_admin role" });
      }

      const body = request.body as {
        name?: string;
        holdingName?: string;
        holdingAddress?: Record<string, unknown>;
      };
      const group = await holdingsService.update(request.params.id, body);
      if (!group) return reply.status(404).send({ error: "Group not found" });
      return reply.send(group);
    },
  });

  // POST /api/v1/holdings/:id/tenants — add tenant to holding
  fastify.post<{ Params: { id: string } }>("/api/v1/holdings/:id/tenants", {
    onRequest: [fastify.authenticate],
    schema: {
      description: "Add a tenant to a holding",
      tags: ["Holdings"],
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
      const tenant = await holdingsService.addTenant(request.params.id, tenantId);
      if (!tenant) return reply.status(404).send({ error: "Tenant not found" });
      return reply.send(tenant);
    },
  });

  // DELETE /api/v1/holdings/:id/tenants/:tenantId — remove tenant from holding
  fastify.delete<{ Params: { id: string; tenantId: string } }>(
    "/api/v1/holdings/:id/tenants/:tenantId",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Remove a tenant from a holding",
        tags: ["Holdings"],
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
        const tenant = await holdingsService.removeTenant(
          request.params.id,
          request.params.tenantId
        );
        if (!tenant) return reply.status(404).send({ error: "Tenant not found in holding" });
        return reply.send({ success: true });
      },
    }
  );

  // GET /api/v1/holdings/:id/tenants — list tenants in holding
  fastify.get<{ Params: { id: string } }>("/api/v1/holdings/:id/tenants", {
    onRequest: [fastify.authenticate],
    schema: {
      description: "List tenants in a holding",
      tags: ["Holdings"],
      params: {
        type: "object",
        properties: { id: { type: "string" } },
      },
    },
    handler: async (request, reply) => {
      const user = request.user;
      if (!user) return reply.status(401).send({ error: "Unauthorized" });

      const membership = await holdingsService.getUserMembership(user.id, request.params.id);
      if (!membership) return reply.status(403).send({ error: "Not a holding member" });

      const tenants = await holdingsService.listTenants(request.params.id);
      return reply.send(tenants);
    },
  });

  // GET /api/v1/ik-nummern/check?ik=XXXXXXXXX — uniqueness check for IK-Nummer
  fastify.get("/api/v1/ik-nummern/check", {
    onRequest: [fastify.authenticate],
    schema: {
      description: "Check if an IK-Nummer is available (not already assigned to a tenant)",
      tags: ["IK-Nummern", "Holdings"],
      querystring: {
        type: "object",
        required: ["ik"],
        properties: {
          ik: { type: "string" },
        },
      },
      response: {
        200: {
          type: "object",
          properties: {
            available: { type: "boolean" },
          },
        },
        403: {
          type: "object",
          properties: {
            error: { type: "string" },
            message: { type: "string" },
          },
        },
      },
    },
    handler: async (request, reply) => {
      const user = request.user;
      if (!user) return reply.status(401).send({ error: "Unauthorized" });

      if (!["holding_admin", "admin"].includes(user.role)) {
        return reply.status(403).send({
          error: "FORBIDDEN",
          message: "Nur holding_admin oder admin können IK-Nummer prüfen",
        });
      }

      const { ik } = request.query as { ik: string };
      if (!IK_REGEX.test(ik)) {
        return reply.status(422).send({
          error: "Validation Error",
          message: "IK-Nummer muss genau 9 Ziffern enthalten",
        });
      }

      const result = await holdingsService.ikCheck(ik);
      return reply.send(result);
    },
  });

  // POST /api/v1/holdings/:holdingId/mandanten — create mandant under holding
  fastify.post<{ Params: { holdingId: string } }>("/api/v1/holdings/:holdingId/mandanten", {
    onRequest: [fastify.authenticate],
    schema: {
      description: "Create a new mandant (tenant) within a holding",
      tags: ["Holdings"],
      params: {
        type: "object",
        properties: { holdingId: { type: "string" } },
      },
      body: {
        type: "object",
        required: ["name", "ikNummer", "bundesland"],
        properties: {
          name: { type: "string", minLength: 1, maxLength: 255 },
          ikNummer: { type: "string" },
          bundesland: { type: "string", minLength: 2, maxLength: 100 },
          strasse: { type: "string" },
          plz: { type: "string" },
          ort: { type: "string" },
          adminEmail: { type: "string", format: "email" },
        },
      },
      response: {
        201: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            slug: { type: "string" },
            ikNummer: { type: "string" },
            bundesland: { type: "string" },
            holdingId: { type: "string" },
            active: { type: "boolean" },
            createdAt: { type: "string" },
            updatedAt: { type: "string" },
          },
        },
      },
    },
    handler: async (request, reply) => {
      const user = request.user;
      if (!user) return reply.status(401).send({ error: "Unauthorized" });

      if (!["holding_admin", "admin"].includes(user.role)) {
        return reply.status(403).send({
          error: "FORBIDDEN",
          message: "Nur holding_admin oder admin können Mandant erstellen",
        });
      }

      const holdingId = request.params.holdingId;
      const holding = await holdingsService.getById(holdingId);
      if (!holding) {
        return reply.status(404).send({ error: "Holding not found" });
      }

      const body = request.body as {
        name: string;
        ikNummer: string;
        bundesland: string;
        strasse?: string;
        plz?: string;
        ort?: string;
        adminEmail?: string;
      };

      if (!IK_REGEX.test(body.ikNummer)) {
        return reply.status(422).send({
          error: "Validation Error",
          message: "IK-Nummer muss genau 9 Ziffern enthalten",
        });
      }

      const ikCheck = await holdingsService.ikCheck(body.ikNummer);
      if (!ikCheck.available) {
        return reply.status(409).send({
          code: "IK_ALREADY_EXISTS",
          message: "IK-Nummer bereits vergeben",
        });
      }

      const mandant = await holdingsService.createMandant(holdingId, {
        name: body.name,
        ikNummer: body.ikNummer,
        bundesland: body.bundesland,
        strasse: body.strasse,
        plz: body.plz,
        ort: body.ort,
        adminEmail: body.adminEmail,
      });

      return reply.status(201).send(mandant);
    },
  });
}
