import { registerAuthRoutes, registerOtpRoutes } from "./routes/index.js";

export async function registerAuthModule(fastify: any) {
  await registerAuthRoutes(fastify);
  await registerOtpRoutes(fastify);
}

export { AuthService } from "./services/index.js";
