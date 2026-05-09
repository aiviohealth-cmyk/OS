import { registerUserMeRoutes } from "./routes/me.js";

export async function registerUsersModule(fastify: any) {
  await registerUserMeRoutes(fastify);
}

export { UserSettingsService } from "./services/user-settings.js";
