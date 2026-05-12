import { db, vehicles, eq, and } from "@aivio/db";

type DeleteFahrzeugOptions = {
  tenantId: string;
  fahrzeugId: string;
};

export async function deleteFahrzeug({ tenantId, fahrzeugId }: DeleteFahrzeugOptions) {
  const [existing] = await db
    .select()
    .from(vehicles)
    .where(and(eq(vehicles.id, fahrzeugId), eq(vehicles.tenantId, tenantId)))
    .limit(1);

  if (!existing) {
    throw new Error("Fahrzeug not found");
  }

  await db
    .delete(vehicles)
    .where(and(eq(vehicles.id, fahrzeugId), eq(vehicles.tenantId, tenantId)));
}
