import type { FastifyInstance } from "fastify";
import createFahrzeugHandler from "./create.js";
import getFahrzeugeHandler from "./get.js";
import updateFahrzeugHandler from "./update.js";
import deleteFahrzeugHandler from "./delete.js";

async function fahrzeugeRoutes(fastify: FastifyInstance) {
  fastify.addHook("onRequest", fastify.authenticate);

  fastify.get(
    "/",
    {
      schema: {
        description: "Get all Fahrzeuge for the current tenant",
        tags: ["fahrzeuge"],
        response: {
          200: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                name: { type: "string" },
                licensePlate: { type: "string" },
                type: { type: "string" },
                capacityPersons: { type: "number" },
                notes: { type: "string" },
                status: { type: "string" },
              },
            },
          },
        },
      },
    },
    getFahrzeugeHandler
  );

  fastify.post(
    "/",
    {
      schema: {
        description: "Create a new Fahrzeug",
        tags: ["fahrzeuge"],
        body: {
          type: "object",
          required: ["name", "type"],
          properties: {
            name: { type: "string" },
            licensePlate: { type: "string" },
            type: {
              type: "string",
              enum: ["pkw", "e_pkw", "transporter", "kleinbus", "roller", "other"],
            },
            capacityPersons: { type: "number" },
            notes: { type: "string" },
            subTenantId: { type: "string" },
          },
        },
        response: {
          201: {
            type: "object",
            properties: {
              id: { type: "string" },
              name: { type: "string" },
              licensePlate: { type: "string" },
              type: { type: "string" },
              capacityPersons: { type: "number" },
              notes: { type: "string" },
              status: { type: "string" },
            },
          },
        },
      },
    },
    createFahrzeugHandler
  );

  fastify.put(
    "/:id",
    {
      schema: {
        description: "Update a Fahrzeug",
        tags: ["fahrzeuge"],
        params: {
          type: "object",
          required: ["id"],
          properties: {
            id: { type: "string" },
          },
        },
        body: {
          type: "object",
          properties: {
            name: { type: "string" },
            licensePlate: { type: "string" },
            type: {
              type: "string",
              enum: ["pkw", "e_pkw", "transporter", "kleinbus", "roller", "other"],
            },
            capacityPersons: { type: "number" },
            notes: { type: "string" },
            status: {
              type: "string",
              enum: ["active", "inactive", "in_maintenance"],
            },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              id: { type: "string" },
              name: { type: "string" },
              licensePlate: { type: "string" },
              type: { type: "string" },
              capacityPersons: { type: "number" },
              notes: { type: "string" },
              status: { type: "string" },
            },
          },
        },
      },
    },
    updateFahrzeugHandler
  );

  fastify.delete(
    "/:id",
    {
      schema: {
        description: "Delete a Fahrzeug",
        tags: ["fahrzeuge"],
        params: {
          type: "object",
          required: ["id"],
          properties: {
            id: { type: "string" },
          },
        },
        response: {
          204: {
            type: "null",
          },
        },
      },
    },
    deleteFahrzeugHandler
  );
}

export default fahrzeugeRoutes;
