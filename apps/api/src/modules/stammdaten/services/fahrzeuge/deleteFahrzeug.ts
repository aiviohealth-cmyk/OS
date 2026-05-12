import { db, vehicles, eq, and } from "@aivio/db";

type DeleteFahrzeugOptions = {
  tenantId: string;
  fahrzeugId: string;
};

export async function deleteFahrzeug({ tenantId, fahrzeugId }: DeleteFahrzeugOptions) {
  await db
    .delete(vehicles)
    .where(and(eq(vehicles.id, fahrzeugId), eq(vehicles.tenantId, tenantId)));
}
