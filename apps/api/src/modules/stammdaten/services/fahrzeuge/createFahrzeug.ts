import { db, vehicles } from "@aivio/db";

export type FahrzeugCreate = {
  name: string;
  licensePlate?: string;
  type: "pkw" | "e_pkw" | "transporter" | "kleinbus" | "roller" | "other";
  capacityPersons?: number;
  notes?: string;
  subTenantId?: string;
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
