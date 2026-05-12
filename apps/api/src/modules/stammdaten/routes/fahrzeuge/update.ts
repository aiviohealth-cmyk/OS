import type { FastifyRequest, FastifyReply } from "fastify";
import { updateFahrzeug } from "../../services/fahrzeuge/index.js";
import { FahrzeugUpdateSchema } from "../../../../schemas/stammdaten.js";

export default async function updateFahrzeugHandler(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
) {
  const tenantId = (request.user as any).tenantId;
  const fahrzeugId = request.params.id;
  const input = FahrzeugUpdateSchema.parse(request.body);

  const fahrzeug = await updateFahrzeug({ tenantId, fahrzeugId, input });
  return reply.send(fahrzeug);
}
