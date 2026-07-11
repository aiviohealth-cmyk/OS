import {
  and,
  billingClaims,
  createTenantDb,
  employeeSubTenants,
  eq,
  orgUnits,
  patients,
  subTenants,
  tours,
  users,
  vehicles,
} from "@orai/db";
import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

const HardDeleteSubTenantSchema = z.object({
  successorId: z.string().uuid(),
});

export async function registerHardDeleteSubTenantRoute(fastify: any) {
  fastify.delete(
    "/api/v1/mandanten/:id/teilmandanten/:teilId",
    {
      onRequest: [fastify.authenticate],
      schema: { body: { type: "object" } },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const tenantId = user.tenantId;

      if (user.role !== "admin") {
        return reply.code(403).send({
          error: {
            code: "FORBIDDEN",
            message: "Nur GF kann Teilmandanten löschen",
          },
        });
      }

      try {
        const { id, teilId } = request.params as { id: string; teilId: string };

        if (id !== tenantId) {
          return reply.code(403).send({
            error: {
              code: "FORBIDDEN",
              message: "Sie können nur Teilmandanten Ihres eigenen Mandanten löschen",
            },
          });
        }

        const body = request.body as any;
        const validation = HardDeleteSubTenantSchema.safeParse(body);
        if (!validation.success) {
          return reply.code(400).send({
            error: {
              code: "VALIDATION_ERROR",
              message: validation.error.message,
            },
          });
        }

        const { successorId } = validation.data;

        if (successorId === teilId) {
          return reply.code(400).send({
            error: {
              code: "VALIDATION_ERROR",
              message: "Nachfolger darf nicht der zu löschende Teilmandant selbst sein",
            },
          });
        }

        const db = await createTenantDb(tenantId);

        const result = await db.transaction(async (tx) => {
          const sourceSubTenant = await tx
            .select({ id: subTenants.id, name: subTenants.name })
            .from(subTenants)
            .where(and(eq(subTenants.id, teilId), eq(subTenants.tenantId, tenantId)));

          if (sourceSubTenant.length === 0) {
            return { status: "not_found" as const };
          }

          const successor = await tx
            .select({ id: subTenants.id })
            .from(subTenants)
            .where(and(eq(subTenants.id, successorId), eq(subTenants.tenantId, tenantId)));

          if (successor.length === 0) {
            return { status: "successor_not_found" as const };
          }

          const migrationOps: Promise<any>[] = [];

          migrationOps.push(
            tx
              .update(patients)
              .set({ subTenantId: successorId })
              .where(and(eq(patients.subTenantId, teilId), eq(patients.tenantId, tenantId)) as any)
          );

          migrationOps.push(
            tx
              .update(tours)
              .set({ subTenantId: successorId })
              .where(and(eq(tours.subTenantId, teilId), eq(tours.tenantId, tenantId)) as any)
          );

          migrationOps.push(
            tx
              .update(billingClaims)
              .set({ subTenantId: successorId })
              .where(
                and(
                  eq(billingClaims.subTenantId, teilId),
                  eq(billingClaims.tenantId, tenantId)
                ) as any
              )
          );

          migrationOps.push(
            tx
              .update(vehicles)
              .set({ subTenantId: successorId })
              .where(and(eq(vehicles.subTenantId, teilId), eq(vehicles.tenantId, tenantId)) as any)
          );

          migrationOps.push(
            tx
              .update(users)
              .set({ subTenantId: successorId })
              .where(and(eq(users.subTenantId, teilId), eq(users.tenantId, tenantId)) as any)
          );

          migrationOps.push(
            tx
              .update(orgUnits)
              .set({ refSubTenantId: successorId })
              .where(
                and(eq(orgUnits.refSubTenantId, teilId), eq(orgUnits.refTenantId, tenantId)) as any
              )
          );

          migrationOps.push(
            tx.delete(employeeSubTenants).where(eq(employeeSubTenants.subTenantId, teilId as any))
          );

          await Promise.all(migrationOps);

          await tx
            .delete(subTenants)
            .where(and(eq(subTenants.id, teilId), eq(subTenants.tenantId, tenantId)));

          return { status: "deleted" as const };
        });

        if (result.status === "not_found") {
          return reply.code(404).send({
            error: { code: "NOT_FOUND", message: "Teilmandant nicht gefunden" },
          });
        }

        if (result.status === "successor_not_found") {
          return reply.code(404).send({
            error: { code: "NOT_FOUND", message: "Nachfolger-Teilmandant nicht gefunden" },
          });
        }

        return reply.code(200).send({
          data: {
            deletedId: teilId,
            migratedTo: successorId,
            message: "Teilmandant gelöscht, alle Daten zum Nachfolger migriert",
          },
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete sub-tenant";
        return reply.code(500).send({ error: { code: "INTERNAL_ERROR", message } });
      }
    }
  );
}
