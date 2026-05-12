import type { FastifyRequest, FastifyReply } from "fastify";
import { createFahrzeug } from "../../services/fahrzeuge/index.js";
import { FahrzeugCreateSchema } from "../../../../schemas/stammdaten.js";

export default async function createFahrzeugHandler(request: FastifyRequest, reply: FastifyReply) {
  const tenantId = (request.user as any).tenantId;
  const input = FahrzeugCreateSchema.parse(request.body);

  const fahrzeug = await createFahrzeug(tenantId, input);
  return reply.status(201).send(fahrzeug);
}
