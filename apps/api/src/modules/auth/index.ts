import { registerAuthRoutes } from "./routes/index.js";

export async function registerAuthModule(fastify: any) {
  await registerAuthRoutes(fastify);
}

export { AuthService } from "./services/index.js";
