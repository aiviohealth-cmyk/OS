import { registerAuthRoutes, registerOAuthRoutes } from "./routes/index.js";

export async function registerAuthModule(fastify: any) {
  await registerAuthRoutes(fastify);
  await registerOAuthRoutes(fastify);
}

export { AuthService, OtpService, SmsService } from "./services/index.js";
