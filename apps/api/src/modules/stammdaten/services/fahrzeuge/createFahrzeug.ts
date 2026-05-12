import { db, vehicles, eq, type NewVehicle } from "@aivio/db";
import type { FahrzeugCreate } from "../../../../schemas/stammdaten.js";

export async function createFahrzeug(tenantId: string, input: FahrzeugCreate) {
  if (input.licensePlate) {
    const [existing] = await db
      .select()
      .from(vehicles)
      .where(eq(vehicles.licensePlate, input.licensePlate))
      .limit(1);

    if (existing) {
      throw new Error("Kennzeichen already exists");
    }
  }

  const [fahrzeug] = await db
    .insert(vehicles)
    .values({ ...input, tenantId } as NewVehicle)
    .returning();

  return fahrzeug;
}
