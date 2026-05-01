import type { FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { AuthService } from "../services/auth.js";
import { db } from "@aivio/db";

const LoginSchema = z.union([
  z.object({ email: z.string().email(), password: z.string().min(6) }),
  z.object({ compositeId: z.string().regex(/^\d+:\d+$/), password: z.string().min(6) }),
]);

const RefreshSchema = z.object({
  refreshToken: z.string(),
});

const LogoutSchema = z.object({
  refreshToken: z.string(),
});

export async function registerAuthRoutes(fastify: any) {
  const authService = new AuthService(db);

  // POST /api/v1/auth/login
  fastify.post(
    "/api/v1/auth/login",
    {
      schema: {
        description: "Login with email or composite-ID (tenantNumber:employeeNumber)",
        tags: ["Auth"],
        body: {
          oneOf: [
            {
              type: "object",
              required: ["email", "password"],
              properties: {
                email: { type: "string", format: "email" },
                password: { type: "string", minLength: 6 },
              },
            },
            {
              type: "object",
              required: ["compositeId", "password"],
              properties: {
                compositeId: { type: "string", pattern: "^\\d+:\\d+$" },
                password: { type: "string", minLength: 6 },
              },
            },
          ],
        },
        response: {
          200: {
            type: "object",
            properties: {
              accessToken: { type: "string" },
              refreshToken: { type: "string" },
              user: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  email: { type: "string" },
                  firstName: { type: "string" },
                  lastName: { type: "string" },
                  role: { type: "string" },
                  tenantId: { type: "string" },
                },
              },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const parsed = LoginSchema.parse(request.body) as
          | { email: string; password: string }
          | { compositeId: string; password: string };

        const { user, refreshToken } = await authService.login(parsed);

        const accessToken = fastify.jwt.sign(
          {
            id: user.id,
            email: user.email,
            tenantId: user.tenantId,
            role: user.role,
          },
          { expiresIn: "15m" }
        );

        return reply.code(200).send({
          accessToken,
          refreshToken,
          user,
        });
      } catch (error: any) {
        const statusCode = error.message === "Invalid credentials" ? 401 : 400;
        return reply.code(statusCode).send({
          error: error.message || "Authentication failed",
        });
      }
    }
  );

  // POST /api/v1/auth/refresh
  fastify.post(
    "/api/v1/auth/refresh",
    {
      schema: {
        description: "Refresh access token using refresh token",
        tags: ["Auth"],
        body: {
          type: "object",
          required: ["refreshToken"],
          properties: {
            refreshToken: { type: "string" },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              accessToken: { type: "string" },
              refreshToken: { type: "string" },
              user: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  email: { type: "string" },
                  firstName: { type: "string" },
                  lastName: { type: "string" },
                  role: { type: "string" },
                  tenantId: { type: "string" },
                },
              },
            },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { refreshToken } = RefreshSchema.parse(request.body);

        const { user, refreshToken: newRefreshToken } = await authService.refresh(refreshToken);

        const accessToken = fastify.jwt.sign(
          {
            id: user.id,
            email: user.email,
            tenantId: user.tenantId,
            role: user.role,
          },
          { expiresIn: "15m" }
        );

        return reply.code(200).send({
          accessToken,
          refreshToken: newRefreshToken,
          user,
        });
      } catch (error: any) {
        return reply.code(401).send({
          error: error.message || "Refresh failed",
        });
      }
    }
  );

  // POST /api/v1/auth/logout
  fastify.post(
    "/api/v1/auth/logout",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Logout and invalidate refresh token",
        tags: ["Auth"],
        body: {
          type: "object",
          required: ["refreshToken"],
          properties: {
            refreshToken: { type: "string" },
          },
        },
        response: {
          204: {
            description: "Successfully logged out",
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { refreshToken } = LogoutSchema.parse(request.body);

        await authService.logout(refreshToken);

        return reply.code(204).send();
      } catch (error: any) {
        return reply.code(400).send({
          error: error.message || "Logout failed",
        });
      }
    }
  );
}
