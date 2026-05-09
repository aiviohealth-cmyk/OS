import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import Fastify, {
  type FastifyInstance,
  type FastifyRequest,
  type FastifyReply,
} from "fastify";
import rateLimit from "@fastify/rate-limit";
import jwt from "@fastify/jwt";

vi.mock("@aivio/db", () => ({ db: {} }));

vi.mock("../services/auth.js", () => ({
  AuthService: vi.fn().mockImplementation(() => ({
    login: vi.fn().mockRejectedValue(new Error("Invalid credentials")),
    refresh: vi.fn().mockRejectedValue(new Error("Invalid refresh token")),
    logout: vi.fn().mockResolvedValue(undefined),
  })),
}));

async function buildTestApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });
  await app.register(rateLimit, { max: 100, timeWindow: "1 minute" });
  await app.register(jwt, { secret: "test-secret-32-bytes-long-enough!" });
  app.decorate(
    "authenticate",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.send(err);
      }
    },
  );
  const { registerAuthRoutes } = await import("../routes/auth.js");
  await registerAuthRoutes(app);
  await app.ready();
  return app;
}

describe("Auth endpoint rate limiting", () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    vi.resetModules();
    app = await buildTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it("blocks POST /api/v1/auth/login after 10 requests per minute", async () => {
    for (let i = 0; i < 10; i++) {
      await app.inject({
        method: "POST",
        url: "/api/v1/auth/login",
        payload: {
          email: "x@example.com",
          password: "Test@123",
          tenantId: "t1",
        },
      });
    }
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "x@example.com", password: "Test@123", tenantId: "t1" },
    });
    expect(res.statusCode).toBe(429);
  });

  it("blocks POST /api/v1/auth/refresh after 10 requests per minute", async () => {
    for (let i = 0; i < 10; i++) {
      await app.inject({
        method: "POST",
        url: "/api/v1/auth/refresh",
        payload: { refreshToken: "some-token" },
      });
    }
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/auth/refresh",
      payload: { refreshToken: "some-token" },
    });
    expect(res.statusCode).toBe(429);
  });

  it("blocks POST /api/v1/auth/logout after 10 requests per minute", async () => {
    const validToken = app.jwt.sign({
      id: "u1",
      email: "x@e.com",
      tenantId: "t1",
      role: "admin",
    });
    const headers = { authorization: `Bearer ${validToken}` };

    for (let i = 0; i < 10; i++) {
      await app.inject({
        method: "POST",
        url: "/api/v1/auth/logout",
        headers,
        payload: { refreshToken: "some-token" },
      });
    }
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/auth/logout",
      headers,
      payload: { refreshToken: "some-token" },
    });
    expect(res.statusCode).toBe(429);
  });
});
