import { ForbiddenError } from "./tenant-context.js";

/**
 * Middleware factory: checks if user has ANY of the required roles
 * Usage: onRequest: [requireAnyRole(["admin", "coordinator"])]
 */
export function requireAnyRole(requiredRoles: string[]) {
  return async function requireAnyRoleMiddleware(request: any, reply: any) {
    const user = request.user as any;

    if (!user) {
      throw new ForbiddenError("Unauthorized");
    }

    const userRoles = user.roles || [user.role];
    const hasAccess = requiredRoles.some((required) => userRoles.includes(required));

    if (!hasAccess) {
      throw new ForbiddenError(`Requires one of roles: ${requiredRoles.join(", ")}`);
    }
  };
}

/**
 * Legacy middleware: checks if user has the specific role
 * For backward compatibility - use requireAnyRole for new code
 */
export function requireRole(requiredRole: string) {
  return requireAnyRole([requiredRole]);
}
