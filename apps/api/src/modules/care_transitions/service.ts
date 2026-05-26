import {
  db,
  careTransitions,
  and,
  eq,
  type NewCareTransition,
  type CareTransition,
} from "@aivio/db";

export class CareTransitionsService {
  constructor(private tenantId: string) {}

  async create(data: Omit<NewCareTransition, "tenantId">): Promise<CareTransition> {
    const [transition] = await db
      .insert(careTransitions)
      .values({
        ...data,
        tenantId: this.tenantId,
      })
      .returning();
    return transition;
  }

  async findByClientId(clientId: string): Promise<CareTransition | null> {
    const [transition] = await db
      .select()
      .from(careTransitions)
      .where(
        and(eq(careTransitions.clientId, clientId), eq(careTransitions.tenantId, this.tenantId))
      );
    return transition || null;
  }

  async findById(id: string): Promise<CareTransition | null> {
    const [transition] = await db
      .select()
      .from(careTransitions)
      .where(and(eq(careTransitions.id, id), eq(careTransitions.tenantId, this.tenantId)));
    return transition || null;
  }

  async update(
    id: string,
    data: Partial<Omit<NewCareTransition, "tenantId">>
  ): Promise<CareTransition | null> {
    const [transition] = await db
      .update(careTransitions)
      .set(data)
      .where(and(eq(careTransitions.id, id), eq(careTransitions.tenantId, this.tenantId)))
      .returning();
    return transition || null;
  }

  async delete(id: string): Promise<boolean> {
    try {
      await db
        .delete(careTransitions)
        .where(and(eq(careTransitions.id, id), eq(careTransitions.tenantId, this.tenantId)));
      return true;
    } catch {
      return false;
    }
  }
}
