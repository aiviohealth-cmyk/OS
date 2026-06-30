import type { FastifyRequest } from "fastify";

export async function requireAdminRole(request: FastifyRequest): Promise<void> {
  const user = request.user as any;

  if (!user) {
    throw new Error("Unauthorized");
  }

  const roles = user.roles || [user.role];

  if (!roles.includes("admin")) {
    throw new Error("Admin role required");
  }
}
