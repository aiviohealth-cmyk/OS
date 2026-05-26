import "@fastify/jwt";
import "fastify";

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: {
      id: string;
      email: string;
      tenantId: string;
      tenantIK?: string;
      role: string;
    };
    user: {
      id: string;
      email: string;
      tenantId: string;
      tenantIK?: string;
      role: string;
    };
  }
}

declare module "fastify" {
  interface FastifyInstance {
    authenticate: (
      request: import("fastify").FastifyRequest,
      reply: import("fastify").FastifyReply
    ) => Promise<void>;
    db: any;
  }

  interface FastifySchema {
    description?: string;
    tags?: string[];
    summary?: string;
    security?: Record<string, string>[];
  }
}
