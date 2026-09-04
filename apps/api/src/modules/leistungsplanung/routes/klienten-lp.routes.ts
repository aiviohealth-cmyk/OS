import type { TenantId } from "@orai/db";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { createTenantDb, and, eq, leistungsplanungPositionen, leistungsplanungen } from "@orai/db";
import { KlientenLpService } from "../services/KlientenLpService.js";

export async function registerKlientenLpRoutes(fastify: FastifyInstance) {
  const auth = { onRequest: [fastify.authenticate] };

  fastify.get(
    "/api/klienten/:id/leistungsplanung",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { id } = request.params as { id: string };

      try {
        const service = new KlientenLpService(tenantId);
        const result = await service.getLeistungsplanungByPatient(id);

        if (!result) {
          return reply
            .code(404)
            .send({ error: { code: "NOT_FOUND", message: "Patient not found" } });
        }

        return reply.code(200).send(result);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to fetch Leistungsplanung";
        fastify.log.error({ err, patientId: id }, "getLeistungsplanung failed");
        return reply.code(500).send({ error: { code: "INTERNAL_ERROR", message: msg } });
      }
    }
  );

  fastify.post(
    "/api/klienten/:id/leistungsplanung",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { id: patientId } = request.params as { id: string };
      const body = request.body as any;

      try {
        const service = new KlientenLpService(tenantId);
        const einsatz = await service.createEinsatz(patientId, {
          blockId: body.blockId,
          name: body.name,
          sgbParagraf: body.sgbParagraf,
          leistungskomplexId: body.leistungskomplexId,
          wochentagBitmask: body.wochentagBitmask,
          wunschzeit: body.wunschzeit,
          wunschzeitTyp:
            (body.wunschzeitTyp === "flexibel" ? "flex" : body.wunschzeitTyp) || "flex",
          reihenfolge: body.reihenfolge,
          positionen: body.positionen,
        });

        return reply.code(201).send(einsatz);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to create Einsatz";
        fastify.log.error({ err, patientId }, "createEinsatz failed");
        return reply.code(400).send({ error: { code: "CREATE_ERROR", message: msg } });
      }
    }
  );

  fastify.patch(
    "/api/klienten/:id/leistungsplanung/:einsatzId",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { einsatzId } = request.params as { einsatzId: string };
      const body = request.body as any;

      try {
        const service = new KlientenLpService(tenantId);
        const updated = await service.updateEinsatz(einsatzId, {
          name: body.name,
          sgbParagraf: body.sgbParagraf,
          leistungskomplexId: body.leistungskomplexId,
          wochentagBitmask: body.wochentagBitmask,
          wunschzeit: body.wunschzeit,
          wunschzeitTyp: body.wunschzeitTyp,
          reihenfolge: body.reihenfolge,
        });

        return reply.code(200).send(updated);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to update Einsatz";
        fastify.log.error({ err, einsatzId }, "updateEinsatz failed");
        return reply.code(400).send({ error: { code: "UPDATE_ERROR", message: msg } });
      }
    }
  );

  fastify.delete(
    "/api/klienten/:id/leistungsplanung/:einsatzId",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { einsatzId } = request.params as { einsatzId: string };

      try {
        const service = new KlientenLpService(tenantId);
        await service.deleteEinsatz(einsatzId);
        return reply.code(204).send();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to delete Einsatz";
        fastify.log.error({ err, einsatzId }, "deleteEinsatz failed");
        return reply.code(400).send({ error: { code: "DELETE_ERROR", message: msg } });
      }
    }
  );

  fastify.post(
    "/api/klienten/:id/leistungsplanung/:einsatzId/clone",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { einsatzId, id: patientId } = request.params as { einsatzId: string; id: string };
      const body = request.body as any;

      try {
        const service = new KlientenLpService(tenantId);
        const cloned = await service.cloneEinsatz(einsatzId, patientId, {
          targetBlockId: body.targetBlockId,
          nameSuffix: body.nameSuffix,
        });

        return reply.code(201).send(cloned);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to clone Einsatz";
        fastify.log.error({ err, einsatzId }, "cloneEinsatz failed");
        return reply.code(400).send({ error: { code: "CLONE_ERROR", message: msg } });
      }
    }
  );

  fastify.post(
    "/api/klienten/:id/leistungsplanung/:einsatzId/positionen",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { id: patientId, einsatzId } = request.params as { id: string; einsatzId: string };
      const body = request.body as any;

      try {
        const db = await createTenantDb(tenantId);

        const activePlan = await db.query.leistungsplanungen.findFirst({
          where: and(
            eq(leistungsplanungen.patientId, patientId),
            eq(leistungsplanungen.tenantId, tenantId),
            eq(leistungsplanungen.status, "freigegeben")
          ),
        });

        if (!activePlan) {
          throw new Error("No approved Leistungsplanung found");
        }

        const [position] = await db
          .insert(leistungsplanungPositionen)
          .values({
            tenantId,
            leistungsplanungId: activePlan.id,
            leistungsplanungEinsatzId: einsatzId,
            leistungskomplexId: body.leistungskomplexId,
            description: body.description,
            unit: body.einheit || body.unit || "einsatz",
            frequency: body.frequency || "weekly",
            unitsPerPeriod: body.menge ?? body.unitsPerPeriod ?? 1,
            priceCents: body.priceCents || 0,
            position: body.position || 0,
            kostentraeger: body.budgetArt || body.kostentraeger || "sgb_xi",
          })
          .returning();

        return reply.code(201).send(position);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to add Position";
        fastify.log.error({ err, einsatzId }, "addPosition failed");
        return reply.code(400).send({ error: { code: "ADD_POSITION_ERROR", message: msg } });
      }
    }
  );

  fastify.patch(
    "/api/klienten/:id/leistungsplanung/:einsatzId/positionen/:posId",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { posId } = request.params as { posId: string };
      const body = request.body as any;

      try {
        const db = await createTenantDb(tenantId);
        const [updated] = await db
          .update(leistungsplanungPositionen)
          .set({
            description: body.description,
            unit: body.unit,
            frequency: body.frequency,
            unitsPerPeriod: body.unitsPerPeriod,
            priceCents: body.priceCents,
            position: body.position,
            kostentraeger: body.kostentraeger,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(leistungsplanungPositionen.id, posId),
              eq(leistungsplanungPositionen.tenantId, tenantId)
            )
          )
          .returning();

        if (!updated) {
          return reply
            .code(404)
            .send({ error: { code: "NOT_FOUND", message: "Position not found" } });
        }

        return reply.code(200).send(updated);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to update Position";
        fastify.log.error({ err, posId }, "updatePosition failed");
        return reply.code(400).send({ error: { code: "UPDATE_POSITION_ERROR", message: msg } });
      }
    }
  );

  fastify.delete(
    "/api/klienten/:id/leistungsplanung/:einsatzId/positionen/:posId",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { posId } = request.params as { posId: string };

      try {
        const db = await createTenantDb(tenantId);
        await db
          .delete(leistungsplanungPositionen)
          .where(
            and(
              eq(leistungsplanungPositionen.id, posId),
              eq(leistungsplanungPositionen.tenantId, tenantId)
            )
          );

        return reply.code(204).send();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to delete Position";
        fastify.log.error({ err, posId }, "deletePosition failed");
        return reply.code(400).send({ error: { code: "DELETE_POSITION_ERROR", message: msg } });
      }
    }
  );

  fastify.get(
    "/api/klienten/:id/budgets",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { id } = request.params as { id: string };

      try {
        const service = new KlientenLpService(tenantId);
        const budget = await service.getPatientBudgets(id);

        return reply.code(200).send(budget ? [budget] : []);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to fetch budgets";
        fastify.log.error({ err, patientId: id }, "getBudgets failed");
        return reply.code(500).send({ error: { code: "BUDGET_ERROR", message: msg } });
      }
    }
  );

  fastify.post(
    "/api/klienten/:id/kostenvoranschlag",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { id } = request.params as { id: string };

      try {
        const service = new KlientenLpService(tenantId);
        const estimate = await service.createKostenvoranschlag(id);

        return reply.code(201).send(estimate);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to create Kostenvoranschlag";
        fastify.log.error({ err, patientId: id }, "createKostenvoranschlag failed");
        return reply.code(400).send({ error: { code: "CREATE_ERROR", message: msg } });
      }
    }
  );

  fastify.get(
    "/api/klienten/:id/kostenvoranschlaege",
    auth,
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = (request.user as any).tenantId as TenantId;
      const { id } = request.params as { id: string };

      try {
        const service = new KlientenLpService(tenantId);
        const estimates = await service.getKostenvoranschlaege(id);

        return reply.code(200).send(estimates);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to fetch Kostenvoranschlaege";
        fastify.log.error({ err, patientId: id }, "getKostenvoranschlaege failed");
        return reply.code(500).send({ error: { code: "FETCH_ERROR", message: msg } });
      }
    }
  );
}
