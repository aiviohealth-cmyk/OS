import { registerAuthRoutes } from "./routes/index.js";

export async function registerAuthModule(fastify: any) {
  await registerAuthRoutes(fastify);
}

export { AuthService, OtpService, SmsService } from "./services/index.js";
