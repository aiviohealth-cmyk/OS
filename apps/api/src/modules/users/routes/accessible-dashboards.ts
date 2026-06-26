import { createTenantDb, eq, users } from "@orai/db";
import type { FastifyReply, FastifyRequest } from "fastify";

type UserRole =
  | "admin"
  | "coordinator"
  | "caregiver"
  | "billing"
  | "readonly"
  | "pflegehilfe"
  | "super_admin";

interface DashboardAccess {
  id: string;
  label: string;
  accessible: boolean;
}

interface DashboardResponse {
  dashboards: DashboardAccess[];
  defaultDashboard: string;
}

const ALL_DASHBOARDS = [
  { id: "gf", label: "Geschäftsführung" },
  { id: "pdl", label: "Pflegedienstleitung" },
  { id: "pflegekraft", label: "Mein Tag" },
  { id: "abrechnung", label: "Abrechnung" },
  { id: "klienten", label: "Klienten" },
] as const;

// Role priority order: highest shown as default
const ROLE_PRIORITY = ["admin", "coordinator", "billing", "caregiver", "pflegehilfe", "readonly"];

function getGrantedDashboards(roles: string[]): Set<string> {
  const granted = new Set<string>();
  if (roles.some((r) => r === "admin")) {
    for (const d of ALL_DASHBOARDS) granted.add(d.id);
    return granted;
  }
  if (roles.some((r) => r === "coordinator")) {
    granted.add("pdl");
    granted.add("pflegekraft");
  }
  if (roles.some((r) => r === "caregiver" || r === "pflegehilfe")) {
    granted.add("pflegekraft");
  }
  if (roles.some((r) => r === "billing")) {
    granted.add("abrechnung");
    granted.add("klienten");
  }
  if (roles.some((r) => r === "readonly")) {
    granted.add("klienten");
  }
  return granted;
}

function getDefaultDashboard(roles: string[], granted: Set<string>): string {
  for (const role of ROLE_PRIORITY) {
    if (!roles.includes(role)) continue;
    if (role === "admin" && granted.has("gf")) return "gf";
    if (role === "coordinator" && granted.has("pdl")) return "pdl";
    if (role === "billing" && granted.has("abrechnung")) return "abrechnung";
    if ((role === "caregiver" || role === "pflegehilfe") && granted.has("pflegekraft"))
      return "pflegekraft";
    if (role === "readonly" && granted.has("klienten")) return "klienten";
  }
  return granted.size > 0 ? [...granted][0] : "pflegekraft";
}

function getAccessibleDashboards(userRoles: UserRole[]): DashboardResponse {
  const roles = userRoles as string[];
  const granted = getGrantedDashboards(roles);

  return {
    dashboards: ALL_DASHBOARDS.map((d) => ({
      id: d.id,
      label: d.label,
      accessible: granted.has(d.id),
    })),
    defaultDashboard: getDefaultDashboard(roles, granted),
  };
}

export async function registerAccessibleDashboardsRoute(fastify: any) {
  fastify.get(
    "/api/v1/users/me/accessible-dashboards",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get dashboards accessible to current user based on roles",
        tags: ["Users"],
        response: {
          200: {
            type: "object",
            properties: {
              dashboards: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    label: { type: "string" },
                    accessible: { type: "boolean" },
                  },
                },
              },
              defaultDashboard: { type: "string" },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;

      try {
        const tenantId = user.tenantId;
        const db = await createTenantDb(tenantId);

        // Get fresh user data with roles array
        const [currentUser] = await db
          .select({ roles: users.roles })
          .from(users)
          .where(eq(users.id, user.id));

        if (!currentUser) {
          return reply.code(404).send({ error: { code: "NOT_FOUND", message: "User not found" } });
        }

        const userRoles = currentUser.roles || [];
        const result = getAccessibleDashboards(userRoles);

        return reply.code(200).send(result);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch dashboards";
        return reply.code(500).send({ error: { code: "INTERNAL_ERROR", message } });
      }
    }
  );
}
