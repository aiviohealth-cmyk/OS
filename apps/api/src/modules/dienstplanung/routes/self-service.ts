// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { SelfServiceService } from "../services/self-service.js";
import { db, staff, eq, and, isNull } from "@aivio/db";

const AVAILABILITY_TYPES = [
  "available",
  "unavailable",
  "vacation",
  "sick",
  "training",
  "requested_off",
] as const;

const verifyPinSchema = z.object({
  staffId: z.string().min(1),
  pin: z.string().min(4).max(8),
});

const setPinSchema = z.object({
  staffId: z.string().min(1),
  pin: z.string().min(4).max(8).regex(/^\d+$/, "PIN must be numeric"),
});

const createAvailabilitySchema = z.object({
  availabilityDate: z.string().date(),
  availabilityType: z.enum(AVAILABILITY_TYPES),
  startTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  endTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  note: z.string().optional(),
});

const createPrivateAppointmentSchema = z.object({
  appointmentDate: z.string().date(),
  startTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  endTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  allDay: z.boolean().default(false),
  title: z.string().optional(),
  note: z.string().optional(),
});

export async function selfServiceRoutes(fastify: FastifyInstance) {
  // POST /v1/self-service/verify-pin — re-authentication for self-service portal
  fastify.post(
    "/v1/self-service/verify-pin",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });
      try {
        const { staffId, pin } = verifyPinSchema.parse(request.body);
        const svc = new SelfServiceService(tenantId);
        const valid = await svc.verifyPin(staffId, pin);
        if (!valid) return reply.status(401).send({ error: "Invalid PIN" });
        return reply.send({ verified: true });
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // POST /v1/self-service/set-pin — admin sets a PIN for a staff member
  fastify.post(
    "/v1/self-service/set-pin",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      const role = request.user?.role;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });
      if (!["admin", "coordinator"].includes(role)) {
        return reply.status(403).send({ error: "Forbidden" });
      }
      try {
        const { staffId, pin } = setPinSchema.parse(request.body);
        const svc = new SelfServiceService(tenantId);
        await svc.setPin(staffId, pin);
        return reply.send({ success: true });
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // GET /v1/self-service/settings — admin reads self-service settings
  fastify.get(
    "/v1/self-service/settings",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });
      const svc = new SelfServiceService(tenantId);
      return reply.send(await svc.getSettings());
    },
  );

  // PATCH /v1/self-service/settings — admin updates self-service settings
  fastify.patch(
    "/v1/self-service/settings",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      const role = request.user?.role;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });
      if (!["admin"].includes(role)) {
        return reply.status(403).send({ error: "Forbidden: admin only" });
      }
      const body = request.body as Record<string, boolean>;
      const svc = new SelfServiceService(tenantId);
      const settings = await svc.updateSettings({
        selfServiceEnabled: body.selfServiceEnabled,
        availabilityFeatureEnabled: body.availabilityFeatureEnabled,
      });
      return reply.send(settings);
    },
  );

  // --- Availability (self-service) ---

  // GET /v1/self-service/:staffId/availability
  fastify.get(
    "/v1/self-service/:staffId/availability",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { staffId } = request.params as { staffId: string };
      const { dateFrom, dateTo } = request.query as Record<string, string>;

      const svc = new SelfServiceService(tenantId);
      const settings = await svc.getSettings();
      if (!settings.availabilityFeatureEnabled) {
        return reply
          .status(403)
          .send({ error: "Availability feature is disabled" });
      }

      const records = await svc.listAvailability(staffId, { dateFrom, dateTo });
      return reply.send(records);
    },
  );

  // POST /v1/self-service/:staffId/availability
  fastify.post(
    "/v1/self-service/:staffId/availability",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { staffId } = request.params as { staffId: string };

      const svc = new SelfServiceService(tenantId);
      const settings = await svc.getSettings();
      if (!settings.availabilityFeatureEnabled) {
        return reply
          .status(403)
          .send({ error: "Availability feature is disabled" });
      }

      try {
        const data = createAvailabilitySchema.parse(request.body);
        const record = await svc.createAvailability(staffId, data);
        return reply.status(201).send(record);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // DELETE /v1/self-service/:staffId/availability/:id
  fastify.delete(
    "/v1/self-service/:staffId/availability/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { staffId, id } = request.params as { staffId: string; id: string };
      const svc = new SelfServiceService(tenantId);
      const deleted = await svc.deleteAvailability(id, staffId);
      if (!deleted)
        return reply
          .status(404)
          .send({ error: "Availability record not found" });
      return reply.status(204).send();
    },
  );

  // --- Private appointments ---

  // GET /v1/self-service/:staffId/private-appointments
  fastify.get(
    "/v1/self-service/:staffId/private-appointments",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { staffId } = request.params as { staffId: string };
      const { dateFrom, dateTo } = request.query as Record<string, string>;

      const svc = new SelfServiceService(tenantId);
      const records = await svc.listPrivateAppointments(staffId, {
        dateFrom,
        dateTo,
      });
      return reply.send(records);
    },
  );

  // POST /v1/self-service/:staffId/private-appointments
  fastify.post(
    "/v1/self-service/:staffId/private-appointments",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { staffId } = request.params as { staffId: string };
      try {
        const data = createPrivateAppointmentSchema.parse(request.body);
        const svc = new SelfServiceService(tenantId);
        const record = await svc.createPrivateAppointment(staffId, data);
        return reply.status(201).send(record);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // DELETE /v1/self-service/:staffId/private-appointments/:id
  fastify.delete(
    "/v1/self-service/:staffId/private-appointments/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { staffId, id } = request.params as { staffId: string; id: string };
      const svc = new SelfServiceService(tenantId);
      const deleted = await svc.deletePrivateAppointment(id, staffId);
      if (!deleted)
        return reply
          .status(404)
          .send({ error: "Private appointment not found" });
      return reply.status(204).send();
    },
  );

  // GET /v1/self-service/admin/private-blocks — admin sees opaque blocked periods
  fastify.get(
    "/v1/self-service/admin/private-blocks",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      const role = request.user?.role;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });
      if (!["admin", "coordinator"].includes(role)) {
        return reply.status(403).send({ error: "Forbidden" });
      }
      const { staffId, dateFrom, dateTo } = request.query as Record<
        string,
        string
      >;
      const svc = new SelfServiceService(tenantId);
      const blocks = await svc.listPrivateBlocksForAdmin({
        staffId,
        dateFrom,
        dateTo,
      });
      return reply.send(blocks);
    },
  );
}
