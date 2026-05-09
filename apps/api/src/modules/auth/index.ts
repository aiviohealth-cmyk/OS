<<<<<<< HEAD
import { registerAuthRoutes, registerOtpRoutes } from "./routes/index.js";

export async function registerAuthModule(fastify: any) {
  await registerAuthRoutes(fastify);
  await registerOtpRoutes(fastify);
=======
import { registerAuthRoutes } from "./routes/index.js";

export async function registerAuthModule(fastify: any) {
  await registerAuthRoutes(fastify);
>>>>>>> develop
}

export { AuthService } from "./services/index.js";
