import type { FastifyReply, FastifyRequest } from "fastify";
import { getFahrzeuge } from "../../services/fahrzeuge/index.js";

export default async function getFahrzeugeHandler(request: FastifyRequest, reply: FastifyReply) {
  const tenantId = (request.user as any).tenantId;
  const query = request.query as any;
  const subTenantId = query?.subTenantId;
  const fahrzeuge = await getFahrzeuge({ tenantId, subTenantId });
  return reply.send(fahrzeuge);
}
