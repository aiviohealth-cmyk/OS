// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { LeistungsplanungService } from "../services/leistungsplanung.js";
import { PflegebudgetService } from "../services/pflegebudget.js";
import { EstimatesService } from "../services/estimates.js";
import { PdfGeneratorService } from "../services/pdf-generator.js";

const positionSchema = z.object({
  leistungskomplexId: z.string().uuid().optional(),
  description: z.string().min(1),
  unit: z.enum(["stunde", "einsatz", "monat", "einheit"]).default("einsatz"),
  frequency: z.enum(["daily", "weekly", "as_needed"]).default("weekly"),
  unitsPerPeriod: z.number().int().positive().default(1),
  priceCents: z.number().int().nonnegative(),
  position: z.number().int().nonnegative().optional(),
});

const createSchema = z.object({
  validFrom: z.string().date(),
  validTo: z.string().date().optional(),
  notes: z.string().optional(),
  positionen: z.array(positionSchema).default([]),
});

const updateSchema = z.object({
  validFrom: z.string().date().optional(),
  validTo: z.string().date().optional().nullable(),
  notes: z.string().optional().nullable(),
  positionen: z.array(positionSchema).optional(),
});

export async function leistungsplanungenRoutes(fastify: FastifyInstance) {
  // GET /v1/kv/patients/:patientId/leistungsplanungen
  fastify.get(
    "/v1/kv/patients/:patientId/leistungsplanungen",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { patientId } = request.params as { patientId: string };
      const { status, limit, offset } = request.query as Record<string, string>;

      const svc = new LeistungsplanungService(tenantId);
      const results = await svc.list({
        patientId,
        status,
        limit: Number(limit) || 50,
        offset: Number(offset) || 0,
      });
      return reply.send(results);
    },
  );

  // POST /v1/kv/patients/:patientId/leistungsplanungen
  fastify.post(
    "/v1/kv/patients/:patientId/leistungsplanungen",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { patientId } = request.params as { patientId: string };
        const data = createSchema.parse(request.body);
        const svc = new LeistungsplanungService(tenantId);
        const result = await svc.create(
          { ...data, patientId },
          request.user.userId,
        );
        return reply.status(201).send(result);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // GET /v1/kv/leistungsplanungen/:id
  fastify.get(
    "/v1/kv/leistungsplanungen/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };
      const svc = new LeistungsplanungService(tenantId);
      const result = await svc.getWithPositionen(id);
      if (!result) return reply.status(404).send({ error: "Not found" });
      return reply.send(result);
    },
  );

  // PATCH /v1/kv/leistungsplanungen/:id
  fastify.patch(
    "/v1/kv/leistungsplanungen/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { id } = request.params as { id: string };
        const data = updateSchema.parse(request.body);
        const svc = new LeistungsplanungService(tenantId);
        const result = await svc.update(id, data);
        if (!result) return reply.status(404).send({ error: "Not found" });
        return reply.send(result);
      } catch (error) {
        if (String(error).includes("Entwurf")) {
          return reply.status(409).send({ error: String(error) });
        }
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // DELETE /v1/kv/leistungsplanungen/:id
  fastify.delete(
    "/v1/kv/leistungsplanungen/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { id } = request.params as { id: string };
        const svc = new LeistungsplanungService(tenantId);
        await svc.softDelete(id);
        return reply.status(204).send();
      } catch (error) {
        return reply.status(409).send({ error: String(error) });
      }
    },
  );

  // POST /v1/kv/leistungsplanungen/:id/freigeben
  // Transitions Entwurf → Freigegeben
  fastify.post(
    "/v1/kv/leistungsplanungen/:id/freigeben",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { id } = request.params as { id: string };
        const svc = new LeistungsplanungService(tenantId);
        const result = await svc.freigeben(id, request.user.userId);
        return reply.send(result);
      } catch (error) {
        return reply.status(409).send({ error: String(error) });
      }
    },
  );

  // POST /v1/kv/leistungsplanungen/:id/neue-version
  // Creates a new Entwurf version from a Freigegeben plan
  fastify.post(
    "/v1/kv/leistungsplanungen/:id/neue-version",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { id } = request.params as { id: string };
        const svc = new LeistungsplanungService(tenantId);
        const result = await svc.neueVersion(id, request.user.userId);
        return reply.status(201).send(result);
      } catch (error) {
        return reply.status(409).send({ error: String(error) });
      }
    },
  );

  // POST /v1/kv/leistungsplanungen/:id/kva/generate
  // Auto-generates a Kostenvoranschlag from this Leistungsplanung
  fastify.post(
    "/v1/kv/leistungsplanungen/:id/kva/generate",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { id } = request.params as { id: string };
        const svc = new LeistungsplanungService(tenantId);
        const kva = await svc.generateKva(id, request.user.userId);
        return reply.status(201).send(kva);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // GET /v1/kv/leistungsplanungen/:id/kva/pdf
  // Generate PDF for the KVA linked to this Leistungsplanung (convenience endpoint)
  fastify.get(
    "/v1/kv/leistungsplanungen/:id/budget-check",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };
      const svc = new LeistungsplanungService(tenantId);
      const planung = await svc.getWithPositionen(id);
      if (!planung) return reply.status(404).send({ error: "Not found" });

      const additionalMonthly = planung.positionen.reduce(
        (sum, p) => sum + p.priceCents * p.unitsPerPeriod,
        0,
      );

      const budgetSvc = new PflegebudgetService(tenantId);
      const check = await budgetSvc.checkBudget(
        planung.patientId,
        additionalMonthly,
      );
      return reply.send(check);
    },
  );
}
