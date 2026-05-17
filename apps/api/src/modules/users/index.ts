import { registerUserMeRoutes } from "./routes/me.js";
import { registerListUsersRoute } from "./routes/list-users.js";
import { registerCreateUserRoute } from "./routes/create-user.js";
import { registerUpdateUserScopeRoute } from "./routes/update-user-scope.js";
import { registerUpdateUserRolesRoute } from "./routes/update-user-roles.js";
import { registerUpdateUserStaffRoute } from "./routes/update-user-staff.js";
import { registerAccessibleDashboardsRoute } from "./routes/accessible-dashboards.js";

export async function registerUsersModule(fastify: any) {
  await registerUserMeRoutes(fastify);
  await registerListUsersRoute(fastify);
  await registerCreateUserRoute(fastify);
  await registerUpdateUserScopeRoute(fastify);
  await registerUpdateUserRolesRoute(fastify);
  await registerUpdateUserStaffRoute(fastify);
  await registerAccessibleDashboardsRoute(fastify);
}

export { UserSettingsService } from "./services/user-settings.js";
