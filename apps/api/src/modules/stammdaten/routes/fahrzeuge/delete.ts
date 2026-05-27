import type { FastifyReply, FastifyRequest } from "fastify";
import { deleteFahrzeug } from "../../services/fahrzeuge/index.js";

export default async function deleteFahrzeugHandler(
  request: FastifyRequest<{
    Params: { id: string };
  }>,
  reply: FastifyReply
) {
  const tenantId = (request.user as any).tenantId;
  const fahrzeugId = request.params.id;

  await deleteFahrzeug({
    tenantId,
    fahrzeugId,
  });

  return reply.status(204).send();
}
