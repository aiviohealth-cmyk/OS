import { db, eq, sql, orgUnits, orgUnitClosure, userHoldingMemberships } from "@orai/db";
import type { FastifyInstance, FastifyRequest } from "fastify";

export interface OrgContext {
  holdingIds: string[];
  tenantId: string;
  subTenantPath: string[];
}

declare module "fastify" {
  interface FastifyRequest {
    orgContext: OrgContext;
  }
}

async function getUserHoldingIds(userId: string): Promise<string[]> {
  const rows = await db
    .select({ holdingId: userHoldingMemberships.holdingId })
    .from(userHoldingMemberships)
    .where(eq(userHoldingMemberships.userId, userId));

  return rows.map((r) => r.holdingId);
}

async function getSubTenantPath(tenantId: string): Promise<string[]> {
  const [orgUnit] = await db
    .select({ id: orgUnits.id })
    .from(orgUnits)
    .where(sql`${orgUnits.kind} = ${"tenant"} AND ${orgUnits.refId} = ${tenantId}`)
    .limit(1);

  if (!orgUnit) return [];

  const subTenantOrgUnits = await db
    .select({ id: orgUnitClosure.ancestorId })
    .from(orgUnitClosure)
    .innerJoin(orgUnits, eq(orgUnitClosure.ancestorId, orgUnits.id))
    .where(
      sql`${orgUnitClosure.descendantId} = ${orgUnit.id} AND ${orgUnits.kind} = ${"sub_tenant"}`
    );

  return subTenantOrgUnits.map((r) => r.id);
}

export default async function orgContextPlugin(instance: FastifyInstance) {
  instance.decorateRequest("orgContext", null);

  instance.addHook("preHandler", async (request: FastifyRequest) => {
    const userId = (request as any).user?.id;
    const tenantId = (request as any).user?.tenantId;

    if (!userId || !tenantId) {
      request.orgContext = { holdingIds: [], tenantId: "", subTenantPath: [] };
      return;
    }

    const [holdingIds, subTenantPath] = await Promise.all([
      getUserHoldingIds(userId),
      getSubTenantPath(tenantId),
    ]);

    request.orgContext = {
      holdingIds,
      tenantId,
      subTenantPath,
    };
  });
}
