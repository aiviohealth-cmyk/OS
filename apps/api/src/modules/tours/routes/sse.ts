import {
  addSubscriber,
  pruneStaleConnections,
  removeSubscriber,
  sendHeartbeat,
} from "../services/sse-broker.js";

const HEARTBEAT_INTERVAL_MS = 30_000;

export async function sseRoutes(fastify: any) {
  // GET /v1/tours/live — Server-Sent Events stream for real-time tour updates
  fastify.get(
    "/v1/tours/live",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "SSE stream for real-time tour/visit events within a tenant",
        tags: ["Tours"],
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      reply.raw.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      });
      reply.raw.flushHeaders();

      // Send an initial connection-acknowledged event
      reply.raw.write("event: connected\ndata: {}\n\n");

      addSubscriber(tenantId, reply);

      const heartbeat = setInterval(() => {
        pruneStaleConnections(tenantId);
        sendHeartbeat(tenantId);
      }, HEARTBEAT_INTERVAL_MS);

      const cleanup = () => {
        clearInterval(heartbeat);
        removeSubscriber(tenantId, reply);
      };

      request.raw.on("close", cleanup);
      request.raw.on("error", cleanup);
      reply.raw.on("close", cleanup);

      request.raw.setTimeout(300_000);

      await new Promise<void>((resolve) => {
        request.raw.on("close", resolve);
      });
    }
  );
}
