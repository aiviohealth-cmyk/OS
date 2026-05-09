import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { VzdService } from "../services/vzd.service.js";
import { StubTiGatewayAdapter } from "../gateway/stub.adapter.js";
import { VzdLookupQuerySchema } from "../schemas/index.js";

const gateway = new StubTiGatewayAdapter();
const svc = new VzdService(gateway);

export async function registerVzdRoutes(fastify: FastifyInstance) {
  const auth = { onRequest: [fastify.authenticate] };

  /**
   * GET /api/v1/ti/vzd/lookup?ikNummer=123456789
   * Query gematik VZD for a facility by IK number.
   * Returns null data if not found (stub returns null in dev/staging).
   */
  fastify.get(
    "/api/v1/ti/vzd/lookup",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const query = VzdLookupQuerySchema.parse(request.query);
      try {
        const result = await svc.lookup(query.ikNummer);
        return reply.code(200).send({ data: result });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "VZD-Abfrage fehlgeschlagen";
        return reply.code(502).send({
          error: { code: "VZD_LOOKUP_FAILED", message },
        });
      }
    },
  );
}
