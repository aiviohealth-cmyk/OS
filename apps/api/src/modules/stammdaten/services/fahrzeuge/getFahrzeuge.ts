import { db, vehicles, eq } from "@aivio/db";

type GetFahrzeugeOptions = {
  tenantId: string;
};

export async function getFahrzeuge({ tenantId }: GetFahrzeugeOptions) {
  return await db.select().from(vehicles).where(eq(vehicles.tenantId, tenantId));
}
