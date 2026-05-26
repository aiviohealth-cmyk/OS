import type { FastifyInstance } from "fastify";
import {
  createRelationshipBiographyHandler,
  getRelationshipBiographyHandler,
  updateRelationshipBiographyHandler,
} from "./controller.js";

async function relationshipBiographyRoutes(fastify: FastifyInstance) {
  fastify.post(
    "/api/v1/patients/:id/biography",
    {
      onRequest: [(fastify as any).authenticate],
      schema: {
        body: {
          type: "object",
          properties: {
            biografieText: { type: "string", nullable: true },
            bezugspersonId: { type: "string", format: "uuid", nullable: true },
          },
          required: ["biografieText"],
        },
        response: {
          201: {
            type: "object",
            properties: {
              id: { type: "string" },
              tenantId: { type: "string" },
              clientId: { type: "string" },
              biografieText: { type: "string", nullable: true },
              bezugspersonId: { type: "string", nullable: true },
              erstelltAm: { type: "string", format: "date" },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" },
              deletedAt: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
            },
          },
        },
      },
    },
    createRelationshipBiographyHandler
  );

  fastify.get(
    "/api/v1/patients/:id/biography",
    {
      onRequest: [(fastify as any).authenticate],
      schema: {
        response: {
          200: {
            type: "object",
            properties: {
              id: { type: "string" },
              tenantId: { type: "string" },
              clientId: { type: "string" },
              biografieText: { type: "string", nullable: true },
              bezugspersonId: { type: "string", nullable: true },
              erstelltAm: { type: "string", format: "date" },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" },
              deletedAt: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
            },
            nullable: true,
          },
          404: {
            type: "object",
            properties: {
              message: { type: "string" },
            },
          },
        },
      },
    },
    getRelationshipBiographyHandler
  );

  fastify.patch(
    "/api/v1/patients/:id/biography",
    {
      onRequest: [(fastify as any).authenticate],
      schema: {
        body: {
          type: "object",
          properties: {
            biografieText: { type: "string", nullable: true },
            bezugspersonId: { type: "string", format: "uuid", nullable: true },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              id: { type: "string" },
              tenantId: { type: "string" },
              clientId: { type: "string" },
              biografieText: { type: "string", nullable: true },
              bezugspersonId: { type: "string", nullable: true },
              erstelltAm: { type: "string", format: "date" },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" },
              deletedAt: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
            },
            nullable: true,
          },
          404: {
            type: "object",
            properties: {
              message: { type: "string" },
            },
          },
        },
      },
    },
    updateRelationshipBiographyHandler
  );
}

export default relationshipBiographyRoutes;
