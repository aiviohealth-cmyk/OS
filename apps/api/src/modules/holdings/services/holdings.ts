import { db, holdings, tenants, userHoldingMemberships } from "@orai/db";
import { and, eq } from "@orai/db";

export type CreateHoldingInput = {
  name: string;
  holdingName?: string;
  holdingAddress?: Record<string, unknown>;
};

export type UpdateHoldingInput = {
  name?: string;
  holdingName?: string;
  holdingAddress?: Record<string, unknown>;
};

export const holdingsService = {
  async listForUser(userId: string) {
    const memberships = await db
      .select({
        holding: holdings,
        roles: userHoldingMemberships.roles,
      })
      .from(userHoldingMemberships)
      .innerJoin(holdings, eq(userHoldingMemberships.holdingId, holdings.id))
      .where(eq(userHoldingMemberships.userId, userId));

    return memberships.map((m) => ({ ...m.holding, roles: m.roles }));
  },

  async getById(holdingId: string) {
    const [holding] = await db.select().from(holdings).where(eq(holdings.id, holdingId)).limit(1);
    return holding ?? null;
  },

  async create(input: CreateHoldingInput) {
    const [holding] = await db
      .insert(holdings)
      .values({
        name: input.name,
        holdingName: input.holdingName,
        holdingAddress: input.holdingAddress,
      } as any)
      .returning();
    return holding;
  },

  async update(holdingId: string, input: UpdateHoldingInput) {
    const [holding] = await db
      .update(holdings)
      .set({
        ...input,
        updatedAt: new Date(),
      } as any)
      .where(eq(holdings.id, holdingId))
      .returning();
    return holding ?? null;
  },

  async addTenant(holdingId: string, tenantId: string) {
    const [tenant] = await db
      .update(tenants)
      .set({ holdingId, updatedAt: new Date() } as any)
      .where(eq(tenants.id, tenantId))
      .returning();
    return tenant ?? null;
  },

  async removeTenant(holdingId: string, tenantId: string) {
    const [tenant] = await db
      .update(tenants)
      .set({ holdingId: null, updatedAt: new Date() } as any)
      .where(and(eq(tenants.id, tenantId), eq(tenants.holdingId, holdingId)))
      .returning();
    return tenant ?? null;
  },

  async listTenants(holdingId: string) {
    return db.select().from(tenants).where(eq(tenants.holdingId, holdingId));
  },

  async getUserMembership(userId: string, holdingId: string) {
    const [row] = await db
      .select()
      .from(userHoldingMemberships)
      .where(
        and(
          eq(userHoldingMemberships.userId, userId),
          eq(userHoldingMemberships.holdingId, holdingId)
        )
      )
      .limit(1);
    return row ?? null;
  },
};
