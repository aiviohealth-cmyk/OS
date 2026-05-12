import { db, vehicles } from "@aivio/db";

export type FahrzeugCreate = {
  name: string;
  licensePlate?: string;
  type: "pkw" | "transporter" | "fahrrad" | "e-bike" | "other";
  capacityPersons?: number;
  notes?: string;
};

export async function createFahrzeug(tenantId: string, input: FahrzeugCreate) {
  const [vehicle] = await db
    .insert(vehicles)
    .values({
      ...input,
      tenantId,
    })
    .returning();

  return vehicle;
}
