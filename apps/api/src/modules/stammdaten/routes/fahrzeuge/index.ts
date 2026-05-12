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
        description: "Get all fahrzeuge for the current tenant",
        tags: ["fahrzeuge"],
        response: {
          200: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                marke: { type: "string" },
                modell: { type: "string" },
                kennzeichen: { type: "string" },
                sitze: { type: "number" },
                elektro: { type: "boolean" },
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
        description: "Create a new fahrzeug",
        tags: ["fahrzeuge"],
        body: {
          type: "object",
          required: ["marke", "modell", "kennzeichen", "sitze", "elektro"],
          properties: {
            marke: { type: "string" },
            modell: { type: "string" },
            kennzeichen: { type: "string" },
            sitze: { type: "number" },
            elektro: { type: "boolean" },
          },
        },
        response: {
          201: {
            type: "object",
            properties: {
              id: { type: "string" },
              marke: { type: "string" },
              modell: { type: "string" },
              kennzeichen: { type: "string" },
              sitze: { type: "number" },
              elektro: { type: "boolean" },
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
        description: "Update a fahrzeug",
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
            marke: { type: "string" },
            modell: { type: "string" },
            kennzeichen: { type: "string" },
            sitze: { type: "number" },
            elektro: { type: "boolean" },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              id: { type: "string" },
              marke: { type: "string" },
              modell: { type: "string" },
              kennzeichen: { type: "string" },
              sitze: { type: "number" },
              elektro: { type: "boolean" },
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
        description: "Delete a fahrzeug",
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
