import { and, db, eq, patients } from "@orai/db";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { KostentraegerEigenanteilService } from "../services/KostentraegerEigenanteilService.js";
import type { CreateEigenanteilInput } from "../services/KostentraegerEigenanteilService.js";

const createSchema = z.object({
  kostentraegerId: z.string().uuid(),
  splitType: z.enum(["percentage", "threshold"]).default("percentage"),
  splitValue: z.number().nonnegative(),
  sortOrder: z.number().int().nonnegative().optional(),
});

const updateSchema = z.object({
  kostentraegerId: z.string().uuid().optional(),
  splitType: z.enum(["percentage", "threshold"]).optional(),
  splitValue: z.number().nonnegative().optional(),
  sortOrder: z.number().int().nonnegative().optional(),
});

async function verifyPatientOwnership(tenantId: string, patientId: string): Promise<boolean> {
  const [patient] = await db
    .select({ id: patients.id })
    .from(patients)
    .where(and(eq(patients.id, patientId), eq(patients.tenantId, tenantId)))
    .limit(1);
  return !!patient;
}

export async function kostentraegerEigenanteilRoutes(fastify: FastifyInstance) {
  fastify.get(
    "/api/v1/patients/:patientId/kostentraeger-eigenanteil",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { patientId } = request.params as { patientId: string };
      if (!(await verifyPatientOwnership(tenantId, patientId))) {
        return reply.status(404).send({ error: "Patient not found" });
      }

      const svc = new KostentraegerEigenanteilService(tenantId);
      return reply.send(await svc.listByPatient(patientId));
    }
  );

  fastify.post(
    "/api/v1/patients/:patientId/kostentraeger-eigenanteil",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { patientId } = request.params as { patientId: string };
        if (!(await verifyPatientOwnership(tenantId, patientId))) {
          return reply.status(404).send({ error: "Patient not found" });
        }

        const body = createSchema.parse(request.body);
        const svc = new KostentraegerEigenanteilService(tenantId);
        return reply
          .status(201)
          .send(await svc.create({ ...body, patientId } as CreateEigenanteilInput));
      } catch {
        return reply.status(400).send({ error: "Invalid input" });
      }
    }
  );

  fastify.patch(
    "/api/v1/patients/:patientId/kostentraeger-eigenanteil/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { patientId, id } = request.params as { patientId: string; id: string };
        if (!(await verifyPatientOwnership(tenantId, patientId))) {
          return reply.status(404).send({ error: "Patient not found" });
        }

        const body = updateSchema.parse(request.body);
        const svc = new KostentraegerEigenanteilService(tenantId);
        return reply.send(await svc.update(id, body));
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Invalid input";
        return reply.status(400).send({ error: msg });
      }
    }
  );

  fastify.delete(
    "/api/v1/patients/:patientId/kostentraeger-eigenanteil/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { patientId, id } = request.params as { patientId: string; id: string };
        if (!(await verifyPatientOwnership(tenantId, patientId))) {
          return reply.status(404).send({ error: "Patient not found" });
        }

        const svc = new KostentraegerEigenanteilService(tenantId);
        await svc.delete(id);
        return reply.status(204).send();
      } catch {
        return reply.status(404).send({ error: "Not found" });
      }
    }
  );
}
