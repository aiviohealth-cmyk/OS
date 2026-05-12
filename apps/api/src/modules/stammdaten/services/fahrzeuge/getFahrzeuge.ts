import { db, vehicles, eq } from "@aivio/db";

export async function getFahrzeuge({ tenantId }: { tenantId: string }) {
  return await db.select().from(vehicles).where(eq(vehicles.tenantId, tenantId));
}
