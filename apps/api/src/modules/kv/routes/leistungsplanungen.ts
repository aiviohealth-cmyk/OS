// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { LeistungsplanungService } from "../services/leistungsplanung.js";
import { PflegebudgetService } from "../services/pflegebudget.js";
import { EstimatesService } from "../services/estimates.js";
import { PdfGeneratorService } from "../services/pdf-generator.js";
import { PflegevertragService } from "../services/pflegevertraege.js";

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
    }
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
        const result = await svc.create({ ...data, patientId }, request.user.userId);
        return reply.status(201).send(result);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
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
    }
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
    }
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
    }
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
    }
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
    }
  );

  // POST /v1/kv/patients/:patientId/leistungsplanungen/:planId/generate-kv
  // Auto-generates a Kostenvoranschlag from this activated (freigegeben) Leistungsplanung
  fastify.post(
    "/v1/kv/patients/:patientId/leistungsplanungen/:planId/generate-kv",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { patientId, planId } = request.params as { patientId: string; planId: string };
        const svc = new LeistungsplanungService(tenantId);

        // Validate that the planung belongs to the patient
        const planung = await svc.getWithPositionen(planId);
        if (!planung) throw new Error("Leistungsplanung nicht gefunden");
        if (planung.patientId !== patientId) {
          throw new Error("Leistungsplanung gehört nicht zu diesem Patienten");
        }

        const kva = await svc.generateKva(planId, request.user.userId);
        return reply.status(201).send(kva);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // POST /v1/kv/leistungsplanungen/:id/kva/generate (legacy)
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
    }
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
        0
      );

      const budgetSvc = new PflegebudgetService(tenantId);
      const check = await budgetSvc.checkBudget(planung.patientId, additionalMonthly);
      return reply.send(check);
    }
  );

  // GET /v1/kv/patients/:patientId/leistungsplanungen/:planId/budget-preview
  // Calculates budget breakdown: sgb_xi, sgb_45b, sgb_37_3, sgb_v
  fastify.get(
    "/v1/kv/patients/:patientId/leistungsplanungen/:planId/budget-preview",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { patientId, planId } = request.params as { patientId: string; planId: string };

      try {
        const svc = new LeistungsplanungService(tenantId);
        const planung = await svc.getWithPositionen(planId);

        if (!planung) return reply.status(404).send({ error: "Plan not found" });
        if (planung.patientId !== patientId) {
          return reply.status(400).send({ error: "Patient ID mismatch" });
        }

        // Calculate budget breakdown by SGB type
        const breakdown = {
          sgb_xi: 0,
          sgb_45b: 0,
          sgb_37_3: 0,
          sgb_v: 0,
        };

        for (const position of planung.positionen) {
          const sgbType = (position as any).sgbType || "sgb_xi";
          const amount = position.priceCents * (position.unitsPerPeriod || 1);

          if (sgbType === "sgb_xi") breakdown.sgb_xi += amount;
          else if (sgbType === "sgb_45b") breakdown.sgb_45b += amount;
          else if (sgbType === "sgb_37_3") breakdown.sgb_37_3 += amount;
          else if (sgbType === "sgb_v") breakdown.sgb_v += amount;
        }

        return reply.send({
          planId,
          patientId,
          breakdown,
          total: breakdown.sgb_xi + breakdown.sgb_45b + breakdown.sgb_37_3 + breakdown.sgb_v,
        });
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // POST /v1/kv/patients/:patientId/leistungsplanungen/:planId/generate-kv
  // Generates Kostenvoranschlag from approved care plan
  fastify.post(
    "/v1/kv/patients/:patientId/leistungsplanungen/:planId/generate-kv",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { patientId, planId } = request.params as { patientId: string; planId: string };

      try {
        const svc = new LeistungsplanungService(tenantId);
        const planung = await svc.getWithPositionen(planId);

        if (!planung) return reply.status(404).send({ error: "Plan not found" });
        if (planung.patientId !== patientId) {
          return reply.status(400).send({ error: "Patient ID mismatch" });
        }
        if ((planung as any).lpStatus !== "approved") {
          return reply
            .status(400)
            .send({ error: "Plan must be approved (freigegeben) to generate KV" });
        }

        const estimateSvc = new EstimatesService(tenantId);
        const items = planung.positionen.map((p: any, i: number) => ({
          leistungskomplexId: p.leistungskomplexId,
          description: p.description,
          unit: p.unit || "einsatz",
          frequency: p.frequency || "weekly",
          unitsPerPeriod: p.unitsPerPeriod || 1,
          priceCents: p.priceCents,
          position: i,
          sgbType: (p as any).sgbType || "sgb_xi",
          budgetArt: (p as any).budgetArt || "sachleistung",
        }));

        const kv = await estimateSvc.create(
          {
            patientId,
            leistungsart: "pflege",
            validFrom: planung.validFrom,
            validTo: planung.validTo || undefined,
            notes: planung.notes || undefined,
            items,
          },
          request.user?.userId
        );

        return reply.status(201).send(kv);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // POST /v1/kv/patients/:patientId/leistungsplanungen/:planId/generate-pflegevertrag
  // Generates Pflegevertrag from approved care plan
  fastify.post(
    "/v1/kv/patients/:patientId/leistungsplanungen/:planId/generate-pflegevertrag",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { patientId, planId } = request.params as { patientId: string; planId: string };

      try {
        const svc = new LeistungsplanungService(tenantId);
        const planung = await svc.getWithPositionen(planId);

        if (!planung) return reply.status(404).send({ error: "Plan not found" });
        if (planung.patientId !== patientId) {
          return reply.status(400).send({ error: "Patient ID mismatch" });
        }
        if ((planung as any).lpStatus !== "approved") {
          return reply
            .status(400)
            .send({ error: "Plan must be approved (freigegeben) to generate Pflegevertrag" });
        }

        // First generate a KV (Kostenvoranschlag) as base
        const estimateSvc = new EstimatesService(tenantId);
        const items = planung.positionen.map((p: any, i: number) => ({
          leistungskomplexId: p.leistungskomplexId,
          description: p.description,
          unit: p.unit || "einsatz",
          frequency: p.frequency || "weekly",
          unitsPerPeriod: p.unitsPerPeriod || 1,
          priceCents: p.priceCents,
          position: i,
          sgbType: (p as any).sgbType || "sgb_xi",
          budgetArt: (p as any).budgetArt || "sachleistung",
        }));

        const kv = await estimateSvc.create(
          {
            patientId,
            leistungsart: "pflege",
            validFrom: planung.validFrom,
            validTo: planung.validTo || undefined,
            notes: planung.notes || undefined,
            items,
          },
          request.user?.userId
        );

        // Accept the KV immediately to allow contract generation
        await estimateSvc.transition(kv.id, "accepted");

        // Generate Pflegevertrag from accepted KV
        const vertragSvc = new PflegevertragService(tenantId);
        const contract = await vertragSvc.createFromEstimate(kv.id, {
          validFrom: planung.validFrom,
          validTo: planung.validTo || undefined,
          careGoals: planung.notes || undefined,
          specialRequirements: undefined,
          paymentTerms: undefined,
        });

        return reply.status(201).send(contract);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );
}
