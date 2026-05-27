import { and, db, eq, vehicles } from "@aivio/db";
import type { SQL } from "drizzle-orm";

export async function getFahrzeuge({
  tenantId,
  subTenantId,
}: {
  tenantId: string;
  subTenantId?: string;
}) {
  const conditions: SQL[] = [eq(vehicles.tenantId, tenantId)];

  if (subTenantId) {
    conditions.push(eq(vehicles.subTenantId, subTenantId));
  }

  return await db
    .select()
    .from(vehicles)
    .where(and(...conditions));
}
