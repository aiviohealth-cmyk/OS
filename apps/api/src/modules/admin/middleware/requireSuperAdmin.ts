import type { FastifyRequest, FastifyReply } from "fastify";

/**
 * Middleware to require super_admin role
 * Only allows users with super_admin role to access protected routes
 */
export async function requireSuperAdmin(request: FastifyRequest, reply: FastifyReply) {
  const user = request.user as any;

  if (!user) {
    return reply.code(401).send({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication required",
      },
    });
  }

  // Check if user has super_admin role
  const roles = user.roles || (user.role ? [user.role] : []);

  if (!roles.includes("super_admin")) {
    return reply.code(403).send({
      error: {
        code: "FORBIDDEN",
        message: "super_admin role required",
      },
    });
  }
}
