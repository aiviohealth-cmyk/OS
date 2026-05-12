import type { FastifyRequest, FastifyReply } from "fastify";
import { getFahrzeuge } from "../../services/fahrzeuge/index.js";

export default async function getFahrzeugeHandler(request: FastifyRequest, reply: FastifyReply) {
  const tenantId = (request.user as any).tenantId;
  const fahrzeuge = await getFahrzeuge({ tenantId });
  return reply.send(fahrzeuge);
}
