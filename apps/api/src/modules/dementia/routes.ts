import type { FastifyInstance } from "fastify";

export default async function dementiaRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get("/clients/:id/dementia-profile", async (_request, reply) => {
    return reply.send({});
  });

  fastify.post("/clients/:id/dementia-profile", async (_request, reply) => {
    return reply.code(201).send({});
  });

  fastify.get("/clients/:id/biography", async (_request, reply) => {
    return reply.send({});
  });

  fastify.post("/clients/:id/biography", async (_request, reply) => {
    return reply.code(201).send({});
  });

  fastify.patch("/tour-assignments/:id/care-continuity", async (_request, reply) => {
    return reply.send({});
  });
}
