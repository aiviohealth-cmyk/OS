import type { FastifyReply, FastifyRequest } from "fastify";
import { type FahrzeugUpdate, updateFahrzeug } from "../../services/fahrzeuge/index.js";

export default async function updateFahrzeugHandler(
  request: FastifyRequest<{
    Params: { id: string };
    Body: FahrzeugUpdate;
  }>,
  reply: FastifyReply
) {
  const tenantId = (request.user as any).tenantId;
  const fahrzeugId = request.params.id;
  const input = request.body;

  const fahrzeug = await updateFahrzeug({
    tenantId,
    fahrzeugId,
    input,
  });

  return reply.send(fahrzeug);
}
