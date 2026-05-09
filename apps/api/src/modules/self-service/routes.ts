// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { scryptSync } from "node:crypto";
import { db, users, staff, staffPrivateAppointments, eq, and } from "@aivio/db";

const verifyPasswordSchema = z.object({
  password: z.string().min(1),
});

const createAppointmentSchema = z.object({
  date: z.string().date(),
  startTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  endTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
});

function verifyPassword(password: string, hash: string): boolean {
  const [salt, storedHash] = hash.split(":");
  if (!salt || !storedHash) return false;
  const computed = scryptSync(password, salt, 32).toString("hex");
  return computed === storedHash;
}

export async function selfServiceRoutes(fastify: FastifyInstance) {
  // POST /v1/self-service/verify-password
  // Requires regular JWT; re-authenticates with password to get a 15-min self-service token.
  fastify.post(
    "/v1/self-service/verify-password",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      const userId = (request.user as any).id ?? (request.user as any).sub;
      if (!tenantId || !userId)
        return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { password } = verifyPasswordSchema.parse(request.body);

        const [user] = await db
          .select()
          .from(users)
          .where(and(eq(users.id, userId), eq(users.tenantId, tenantId)))
          .limit(1);

        if (!user || !user.active)
          return reply.status(401).send({ error: "Unauthorized" });
        if (!verifyPassword(password, user.passwordHash)) {
          return reply.status(401).send({ error: "Invalid password" });
        }

        // Find linked staff record
        const [staffRecord] = await db
          .select()
          .from(staff)
          .where(and(eq(staff.userId, userId), eq(staff.tenantId, tenantId)))
          .limit(1);

        if (!staffRecord) {
          return reply
            .status(403)
            .send({ error: "No staff record linked to this account" });
        }

        const selfServiceToken = fastify.jwt.sign(
          {
            id: userId,
            tenantId,
            staffId: staffRecord.id,
            isSelfService: true,
          },
          { expiresIn: "15m" },
        );

        return reply.send({ selfServiceToken });
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // GET /v1/self-service/appointments — own appointments only
  fastify.get(
    "/v1/self-service/appointments",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      const staffId = (request.user as any).staffId;
      const isSelfService = (request.user as any).isSelfService === true;

      if (!tenantId || !staffId || !isSelfService) {
        return reply.status(403).send({ error: "Self-service token required" });
      }

      const appointments = await db
        .select()
        .from(staffPrivateAppointments)
        .where(
          and(
            eq(staffPrivateAppointments.tenantId, tenantId),
            eq(staffPrivateAppointments.staffId, staffId),
          ),
        )
        .orderBy(staffPrivateAppointments.appointmentDate);

      return reply.send({ data: appointments });
    },
  );

  // POST /v1/self-service/appointments
  fastify.post(
    "/v1/self-service/appointments",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      const staffId = (request.user as any).staffId;
      const isSelfService = (request.user as any).isSelfService === true;

      if (!tenantId || !staffId || !isSelfService) {
        return reply.status(403).send({ error: "Self-service token required" });
      }

      try {
        const body = createAppointmentSchema.parse(request.body);

        const [appt] = await db
          .insert(staffPrivateAppointments)
          .values({
            tenantId,
            staffId,
            appointmentDate: body.date,
            startTime: body.startTime ?? null,
            endTime: body.endTime ?? null,
          })
          .returning();

        return reply.status(201).send(appt);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // DELETE /v1/self-service/appointments/:id
  fastify.delete<{ Params: { id: string } }>(
    "/v1/self-service/appointments/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      const staffId = (request.user as any).staffId;
      const isSelfService = (request.user as any).isSelfService === true;

      if (!tenantId || !staffId || !isSelfService) {
        return reply.status(403).send({ error: "Self-service token required" });
      }

      const { id } = request.params;

      const deleted = await db
        .delete(staffPrivateAppointments)
        .where(
          and(
            eq(staffPrivateAppointments.id, id),
            eq(staffPrivateAppointments.tenantId, tenantId),
            eq(staffPrivateAppointments.staffId, staffId),
          ),
        )
        .returning();

      if (!deleted.length)
        return reply.status(404).send({ error: "Appointment not found" });
      return reply.status(204).send();
    },
  );
}
