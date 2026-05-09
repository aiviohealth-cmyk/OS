// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { ShiftsService } from "../services/shifts.js";
import { ScheduleGeneratorService } from "../services/schedule-generator.js";
import { detectConflicts } from "../services/conflict-detector.js";
<<<<<<< HEAD
import { db, availability, shifts as shiftsTable, eq, and, isNull, gte, lte } from "@aivio/db";
=======
import {
  db,
  availability,
  shifts as shiftsTable,
  staff,
  eq,
  and,
  isNull,
  gte,
  lte,
} from "@aivio/db";
>>>>>>> develop

const SHIFT_TYPES = ["morning", "afternoon", "evening", "night", "on_call", "custom"] as const;
const SHIFT_STATUSES = ["draft", "published", "confirmed", "cancelled"] as const;

const createShiftSchema = z.object({
  staffId: z.string().min(1),
  shiftDate: z.string().date(),
  shiftType: z.enum(SHIFT_TYPES),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  status: z.enum(SHIFT_STATUSES).default("draft"),
  notes: z.string().optional(),
  templateId: z.string().optional(),
});

const updateShiftSchema = createShiftSchema.partial().omit({ staffId: true });

const generateSchema = z.object({
  year: z.number().int().min(2020).max(2100),
  month: z.number().int().min(1).max(12),
  dryRun: z.boolean().default(false),
});

export async function shiftsRoutes(fastify: FastifyInstance) {
  // GET /v1/shifts
<<<<<<< HEAD
  fastify.get<{ Querystring: Record<string, string> }>(
    "/v1/shifts",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { staffId, status, dateFrom, dateTo, limit, offset } = request.query;
      const svc = new ShiftsService(tenantId);
      const results = await svc.list({
        staffId,
        status,
        dateFrom,
        dateTo,
        limit: Number(limit) || 100,
        offset: Number(offset) || 0,
      });
      return reply.send(results);
    }
  );
=======
  fastify.get("/v1/shifts", { onRequest: [fastify.authenticate] }, async (request, reply) => {
    const tenantId = request.user?.tenantId;
    if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

    const { staffId, status, dateFrom, dateTo, limit, offset } = request.query as Record<
      string,
      string
    >;
    const svc = new ShiftsService(tenantId);
    const results = await svc.list({
      staffId,
      status,
      dateFrom,
      dateTo,
      limit: Number(limit) || 100,
      offset: Number(offset) || 0,
    });
    return reply.send(results);
  });
>>>>>>> develop

  // POST /v1/shifts
  fastify.post("/v1/shifts", { onRequest: [fastify.authenticate] }, async (request, reply) => {
    const tenantId = request.user?.tenantId;
    if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

    try {
      const data = createShiftSchema.parse(request.body);
      const svc = new ShiftsService(tenantId);
<<<<<<< HEAD
      const shift = await svc.create(data as any);
=======
      const shift = await svc.create(data);
>>>>>>> develop
      return reply.status(201).send(shift);
    } catch (error) {
      return reply.status(400).send({ error: String(error) });
    }
  });

  // GET /v1/shifts/month/:year/:month — must be registered before /:id to avoid conflict
<<<<<<< HEAD
  fastify.get<{ Params: { year: string; month: string } }>(
=======
  fastify.get(
>>>>>>> develop
    "/v1/shifts/month/:year/:month",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

<<<<<<< HEAD
      const { year, month } = request.params;
=======
      const { year, month } = request.params as { year: string; month: string };
>>>>>>> develop
      const y = Number(year);
      const m = Number(month);
      if (Number.isNaN(y) || Number.isNaN(m) || m < 1 || m > 12) {
        return reply.status(400).send({ error: "Invalid year/month" });
      }

      const svc = new ShiftsService(tenantId);
      const allShifts = await svc.listByMonth(y, m);

      const staffIds = [...new Set(allShifts.map((s) => s.staffId))];
      return reply.send({ year: y, month: m, shifts: allShifts, staffIds });
    }
  );

  // POST /v1/shifts/generate
  fastify.post(
    "/v1/shifts/generate",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const data = generateSchema.parse(request.body);
        const svc = new ScheduleGeneratorService(tenantId);
<<<<<<< HEAD
        const result = await svc.generate(data as any);
=======
        const result = await svc.generate(data);
>>>>>>> develop
        return reply.send(result);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // GET /v1/shifts/conflicts
<<<<<<< HEAD
  fastify.get<{ Querystring: Record<string, string> }>(
=======
  fastify.get(
>>>>>>> develop
    "/v1/shifts/conflicts",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

<<<<<<< HEAD
      const { year, month, date: singleDate } = request.query;
=======
      const { year, month, date: singleDate } = request.query as Record<string, string>;
>>>>>>> develop

      let dateFrom: string;
      let dateTo: string;

      if (singleDate) {
        dateFrom = singleDate;
        dateTo = singleDate;
      } else if (year && month) {
        const y = Number(year);
        const m = Number(month);
        dateFrom = `${y}-${String(m).padStart(2, "0")}-01`;
        const lastDay = new Date(Date.UTC(y, m, 0)).getDate();
        dateTo = `${y}-${String(m).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
      } else {
        return reply.status(400).send({ error: "Provide year+month or date query params" });
      }

      const [periodShifts, periodAvail] = await Promise.all([
        db
          .select()
          .from(shiftsTable)
          .where(
            and(
              eq(shiftsTable.tenantId, tenantId),
              gte(shiftsTable.shiftDate, dateFrom),
              lte(shiftsTable.shiftDate, dateTo),
              isNull(shiftsTable.deletedAt)
            )
          ),
        db
          .select()
          .from(availability)
          .where(
            and(
              eq(availability.tenantId, tenantId),
              gte(availability.availabilityDate, dateFrom),
              lte(availability.availabilityDate, dateTo)
            )
          ),
      ]);

      const shiftSlots = periodShifts.map((s) => ({
        id: s.id,
        staffId: s.staffId,
        shiftDate: s.shiftDate,
        startTime: s.startTime,
        endTime: s.endTime,
        shiftType: s.shiftType,
      }));

      const availRecords = periodAvail.map((a) => ({
        staffId: a.staffId,
        availabilityDate: a.availabilityDate,
        availabilityType: a.availabilityType,
        startTime: a.startTime,
        endTime: a.endTime,
      }));

      const conflicts = detectConflicts(shiftSlots, availRecords);
      return reply.send({ dateFrom, dateTo, conflicts, total: conflicts.length });
    }
  );

  // GET /v1/shifts/:id
<<<<<<< HEAD
  fastify.get<{ Params: { id: string } }>(
    "/v1/shifts/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const svc = new ShiftsService(tenantId);
      const shift = await svc.getById(request.params.id);
      if (!shift) return reply.status(404).send({ error: "Shift not found" });
      return reply.send(shift);
    }
  );

  // PUT /v1/shifts/:id
  fastify.put<{ Params: { id: string } }>(
    "/v1/shifts/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const data = updateShiftSchema.parse(request.body);
        const svc = new ShiftsService(tenantId);
        const updated = await svc.update(request.params.id, data);
        if (!updated) return reply.status(404).send({ error: "Shift not found" });
        return reply.send(updated);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // DELETE /v1/shifts/:id
  fastify.delete<{ Params: { id: string } }>(
=======
  fastify.get("/v1/shifts/:id", { onRequest: [fastify.authenticate] }, async (request, reply) => {
    const tenantId = request.user?.tenantId;
    if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

    const { id } = request.params as { id: string };
    const svc = new ShiftsService(tenantId);
    const shift = await svc.getById(id);
    if (!shift) return reply.status(404).send({ error: "Shift not found" });
    return reply.send(shift);
  });

  // PUT /v1/shifts/:id
  fastify.put("/v1/shifts/:id", { onRequest: [fastify.authenticate] }, async (request, reply) => {
    const tenantId = request.user?.tenantId;
    if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

    try {
      const { id } = request.params as { id: string };
      const data = updateShiftSchema.parse(request.body);
      const svc = new ShiftsService(tenantId);
      const updated = await svc.update(id, data);
      if (!updated) return reply.status(404).send({ error: "Shift not found" });
      return reply.send(updated);
    } catch (error) {
      return reply.status(400).send({ error: String(error) });
    }
  });

  // DELETE /v1/shifts/:id
  fastify.delete(
>>>>>>> develop
    "/v1/shifts/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

<<<<<<< HEAD
      const svc = new ShiftsService(tenantId);
      const deleted = await svc.softDelete(request.params.id);
      if (!deleted) return reply.status(404).send({ error: "Shift not found" });
      return reply.status(204).send();
    }
  );
=======
      const { id } = request.params as { id: string };
      const svc = new ShiftsService(tenantId);
      const existing = await svc.getById(id);
      if (!existing) return reply.status(404).send({ error: "Shift not found" });
      await svc.softDelete(id);
      return reply.status(204).send();
    }
  );

  // GET /v1/shifts/soll-ist/:year/:month — SOLL/IST hours per staff
  fastify.get(
    "/v1/shifts/soll-ist/:year/:month",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { year, month } = request.params as { year: string; month: string };
      const y = Number(year);
      const m = Number(month);
      if (Number.isNaN(y) || Number.isNaN(m) || m < 1 || m > 12) {
        return reply.status(400).send({ error: "Invalid year/month" });
      }

      const svc = new ScheduleGeneratorService(tenantId);
      const result = await svc.getSollIst(y, m);
      return reply.send({ year: y, month: m, entries: result });
    }
  );
>>>>>>> develop
}
