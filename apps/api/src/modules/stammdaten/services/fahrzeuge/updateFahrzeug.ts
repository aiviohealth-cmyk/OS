import { and, db, eq, vehicles } from "@aivio/db";

export type FahrzeugUpdate = {
  name?: string;
  licensePlate?: string;
  type?: "pkw" | "e_pkw" | "transporter" | "kleinbus" | "roller" | "other";
  capacityPersons?: number;
  notes?: string;
  status?: "active" | "inactive" | "in_maintenance";
};

type UpdateFahrzeugOptions = {
  tenantId: string;
  fahrzeugId: string;
  input: FahrzeugUpdate;
};

export async function updateFahrzeug({ tenantId, fahrzeugId, input }: UpdateFahrzeugOptions) {
  const [vehicle] = await db
    .update(vehicles)
    .set({ ...input, updatedAt: new Date() })
    .where(and(eq(vehicles.id, fahrzeugId), eq(vehicles.tenantId, tenantId)))
    .returning();

  if (!vehicle) {
    throw new Error("Fahrzeug not found");
  }

  return vehicle;
}
