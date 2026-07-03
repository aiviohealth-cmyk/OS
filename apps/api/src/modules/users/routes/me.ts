import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { UserSettingsService } from "../services/user-settings.js";

const ChangePasswordSchema = z.object({
  oldPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

const UpdateSettingsSchema = z
  .object({
    language: z.string().min(2).max(10).optional(),
    notifications: z
      .object({
        email: z.boolean().optional(),
        push: z.boolean().optional(),
        sms: z.boolean().optional(),
      })
      .optional(),
  })
  .passthrough();

const UpdateProfileSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  email: z.string().email().max(255).optional(),
  phone: z.string().max(30).optional(),
});

export async function registerUserMeRoutes(fastify: any) {
  // GET /api/v1/users/me — own profile
  fastify.get(
    "/api/v1/users/me",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const service = new UserSettingsService(user.tenantId);
      const profile = await service.getProfile(user.id);

      if (!profile) {
        return reply.code(404).send({ error: { code: "NOT_FOUND", message: "User not found" } });
      }
      return reply.code(200).send({ data: profile });
    }
  );

  // PATCH /api/v1/users/me/password — change own password
  fastify.patch(
    "/api/v1/users/me/password",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;

      try {
        const { oldPassword, newPassword } = ChangePasswordSchema.parse(request.body);
        const service = new UserSettingsService(user.tenantId);
        await service.changePassword(user.id, oldPassword, newPassword);
        return reply.code(204).send();
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: { code: "VALIDATION_ERROR", message: error.message },
          });
        }
        const msg = error instanceof Error ? error.message : "Failed";
        const statusCode = msg === "Current password is incorrect" ? 403 : 400;
        return reply
          .code(statusCode)
          .send({ error: { code: "PASSWORD_CHANGE_ERROR", message: msg } });
      }
    }
  );

  // PATCH /api/v1/users/me/settings — merge JSONB settings
  fastify.patch(
    "/api/v1/users/me/settings",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;

      try {
        const patch = UpdateSettingsSchema.parse(request.body);
        const service = new UserSettingsService(user.tenantId);
        const updated = await service.updateSettings(user.id, patch);
        return reply.code(200).send({ data: updated });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: { code: "VALIDATION_ERROR", message: error.message },
          });
        }
        return reply.code(400).send({
          error: {
            code: "SETTINGS_ERROR",
            message: error instanceof Error ? error.message : "Failed",
          },
        });
      }
    }
  );

  // PATCH /api/v1/users/me — update own profile
  fastify.patch(
    "/api/v1/users/me",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;

      try {
        const updates = UpdateProfileSchema.parse(request.body);
        const service = new UserSettingsService(user.tenantId);
        const updated = await service.updateProfile(user.id, updates);
        return reply.code(200).send({ data: updated });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(422).send({
            error: { code: "VALIDATION_ERROR", message: error.message },
          });
        }
        const msg = error instanceof Error ? error.message : "Failed";
        const statusCode = msg === "User not found" ? 404 : 400;
        return reply
          .code(statusCode)
          .send({ error: { code: "PROFILE_UPDATE_ERROR", message: msg } });
      }
    }
  );
}
