import type { FastifyRequest, FastifyReply } from "fastify";
import { createFahrzeug, type FahrzeugCreate } from "../../services/fahrzeuge/index.js";

export default async function createFahrzeugHandler(
  request: FastifyRequest<{
    Body: FahrzeugCreate;
  }>,
  reply: FastifyReply
) {
  const tenantId = (request.user as any).tenantId;
  const input = request.body;

  const fahrzeug = await createFahrzeug(tenantId, input);
  return reply.status(201).send(fahrzeug);
}
