import { db, vehicles, eq, and } from "@aivio/db";
import type { FahrzeugUpdate } from "../../../../schemas/stammdaten.js";

type UpdateFahrzeugOptions = {
  tenantId: string;
  fahrzeugId: string;
  input: FahrzeugUpdate;
};

export async function updateFahrzeug({ tenantId, fahrzeugId, input }: UpdateFahrzeugOptions) {
  const [existing] = await db
    .select()
    .from(vehicles)
    .where(and(eq(vehicles.id, fahrzeugId), eq(vehicles.tenantId, tenantId)))
    .limit(1);

  if (!existing) {
    throw new Error("Fahrzeug not found");
  }

  if (input.licensePlate && input.licensePlate !== existing.licensePlate) {
    const [conflict] = await db
      .select()
      .from(vehicles)
      .where(eq(vehicles.licensePlate, input.licensePlate))
      .limit(1);

    if (conflict && conflict.id !== fahrzeugId) {
      throw new Error("Kennzeichen already exists");
    }
  }

  const [fahrzeug] = await db
    .update(vehicles)
    .set(input)
    .where(and(eq(vehicles.id, fahrzeugId), eq(vehicles.tenantId, tenantId)))
    .returning();

  return fahrzeug;
}
