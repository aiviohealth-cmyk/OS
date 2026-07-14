import { and, asc, db, eq, kostentraegerEigenanteil } from "@orai/db";

export type CreateEigenanteilInput = {
  patientId: string;
  kostentraegerId: string;
  splitType: "percentage" | "threshold";
  splitValue: number;
  sortOrder?: number;
};

export type UpdateEigenanteilInput = Partial<Omit<CreateEigenanteilInput, "patientId">>;

export class KostentraegerEigenanteilService {
  constructor(private readonly tenantId: string) {}

  async listByPatient(patientId: string) {
    return db
      .select()
      .from(kostentraegerEigenanteil)
      .where(
        and(
          eq(kostentraegerEigenanteil.tenantId, this.tenantId),
          eq(kostentraegerEigenanteil.patientId, patientId)
        )
      )
      .orderBy(asc(kostentraegerEigenanteil.sortOrder));
  }

  async create(input: CreateEigenanteilInput) {
    const [row] = await db
      .insert(kostentraegerEigenanteil)
      .values({
        tenantId: this.tenantId,
        patientId: input.patientId,
        kostentraegerId: input.kostentraegerId,
        splitType: input.splitType,
        splitValue: String(input.splitValue),
        sortOrder: input.sortOrder ?? 0,
      })
      .returning();
    return row;
  }

  async update(id: string, input: UpdateEigenanteilInput) {
    const setData: Record<string, unknown> = { updatedAt: new Date() };
    if (input.kostentraegerId !== undefined) setData.kostentraegerId = input.kostentraegerId;
    if (input.splitType !== undefined) setData.splitType = input.splitType;
    if (input.splitValue !== undefined) setData.splitValue = String(input.splitValue);
    if (input.sortOrder !== undefined) setData.sortOrder = input.sortOrder;

    const [row] = await db
      .update(kostentraegerEigenanteil)
      .set(setData)
      .where(
        and(
          eq(kostentraegerEigenanteil.id, id),
          eq(kostentraegerEigenanteil.tenantId, this.tenantId)
        )
      )
      .returning();
    if (!row) throw new Error(`Eigenanteil ${id} not found`);
    return row;
  }

  async delete(id: string) {
    const [deleted] = await db
      .delete(kostentraegerEigenanteil)
      .where(
        and(
          eq(kostentraegerEigenanteil.id, id),
          eq(kostentraegerEigenanteil.tenantId, this.tenantId)
        )
      )
      .returning();
    if (!deleted) throw new Error(`Eigenanteil ${id} not found`);
    return deleted;
  }
}
