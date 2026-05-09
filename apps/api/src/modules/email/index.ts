import type { FastifyInstance } from "fastify";
import { registerEmailRoutes } from "./routes/email.routes.js";
<<<<<<< HEAD

export async function registerEmailModule(fastify: FastifyInstance) {
  await fastify.register(async (instance) => {
    await registerEmailRoutes(instance);
=======
import type { EmailDispatchService } from "./services/email-dispatch.service.js";

export async function registerEmailModule(
  fastify: FastifyInstance,
  dispatchService: EmailDispatchService
) {
  await fastify.register(async (instance) => {
    await registerEmailRoutes(instance, dispatchService);
>>>>>>> develop
  });
}

export { EmailSequenceService } from "./services/email-sequence.service.js";
<<<<<<< HEAD
=======
export { EmailDispatchService } from "./services/email-dispatch.service.js";
>>>>>>> develop
