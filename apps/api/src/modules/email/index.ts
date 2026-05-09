import type { FastifyInstance } from "fastify";
import { registerEmailRoutes } from "./routes/email.routes.js";
import type { EmailDispatchService } from "./services/email-dispatch.service.js";

export async function registerEmailModule(
  fastify: FastifyInstance,
  dispatchService: EmailDispatchService,
) {
  await fastify.register(async (instance) => {
    await registerEmailRoutes(instance, dispatchService);
  });
}

export { EmailSequenceService } from "./services/email-sequence.service.js";
export { EmailDispatchService } from "./services/email-dispatch.service.js";
