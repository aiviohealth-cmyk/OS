import { db, tenantGroups, tenants, userGroupMemberships } from "@aivio/db";
import { eq, and } from "@aivio/db";

export type CreateGroupInput = {
  name: string;
  holdingName?: string;
  holdingAddress?: Record<string, unknown>;
};

export type UpdateGroupInput = {
  name?: string;
  holdingName?: string;
  holdingAddress?: Record<string, unknown>;
};

export const tenantGroupsService = {
  async listForUser(userId: string) {
    const memberships = await db
      .select({
        group: tenantGroups,
        roles: userGroupMemberships.roles,
      })
      .from(userGroupMemberships)
      .innerJoin(
        tenantGroups,
        eq(userGroupMemberships.groupId, tenantGroups.id),
      )
      .where(eq(userGroupMemberships.userId, userId));

    return memberships.map((m) => ({ ...m.group, roles: m.roles }));
  },

  async getById(groupId: string) {
    const [group] = await db
      .select()
      .from(tenantGroups)
      .where(eq(tenantGroups.id, groupId))
      .limit(1);
    return group ?? null;
  },

  async create(input: CreateGroupInput) {
    const [group] = await db
      .insert(tenantGroups)
      .values({
        name: input.name,
        holdingName: input.holdingName,
        holdingAddress: input.holdingAddress,
      } as any)
      .returning();
    return group;
  },

  async update(groupId: string, input: UpdateGroupInput) {
    const [group] = await db
      .update(tenantGroups)
      .set({
        ...input,
        updatedAt: new Date(),
      } as any)
      .where(eq(tenantGroups.id, groupId))
      .returning();
    return group ?? null;
  },

  async addTenant(groupId: string, tenantId: string) {
    const [tenant] = await db
      .update(tenants)
      .set({ groupId, updatedAt: new Date() } as any)
      .where(eq(tenants.id, tenantId))
      .returning();
    return tenant ?? null;
  },

  async removeTenant(groupId: string, tenantId: string) {
    const [tenant] = await db
      .update(tenants)
      .set({ groupId: null, updatedAt: new Date() } as any)
      .where(and(eq(tenants.id, tenantId), eq(tenants.groupId, groupId)))
      .returning();
    return tenant ?? null;
  },

  async listTenants(groupId: string) {
    return db.select().from(tenants).where(eq(tenants.groupId, groupId));
  },

  async getUserMembership(userId: string, groupId: string) {
    const [row] = await db
      .select()
      .from(userGroupMemberships)
      .where(
        and(
          eq(userGroupMemberships.userId, userId),
          eq(userGroupMemberships.groupId, groupId),
        ),
      )
      .limit(1);
    return row ?? null;
  },
};
