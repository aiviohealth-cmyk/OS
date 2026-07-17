import { db, eq, sql, orgUnits, orgUnitClosure, userHoldingMemberships, users } from "@orai/db";

export class OrgAccessError extends Error {
  statusCode = 403;
  code = "ORG_ACCESS_DENIED";

  constructor(message = "Access denied: resource belongs to an org unit outside your scope") {
    super(message);
    this.name = "OrgAccessError";
  }
}

async function userIdHasSuperAdmin(userId: string): Promise<boolean> {
  const [user] = await db
    .select({ roles: users.roles })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return user?.roles?.includes("super_admin") ?? false;
}

async function getUserHoldingIds(userId: string): Promise<string[]> {
  const rows = await db
    .select({ holdingId: userHoldingMemberships.holdingId })
    .from(userHoldingMemberships)
    .where(eq(userHoldingMemberships.userId, userId));

  return rows.map((r) => r.holdingId);
}

async function getOrgUnitIdsByHoldingIds(holdingIds: string[]): Promise<string[]> {
  if (holdingIds.length === 0) return [];

  const rows = await db
    .select({ id: orgUnits.id })
    .from(orgUnits)
    .where(
      sql`${orgUnits.orgType} = ${"holding"} AND ${orgUnits.refHoldingId} IN ${sql.join(holdingIds.map((id) => sql`${id}`))}`
    );

  return rows.map((r) => r.id);
}

export async function assertAccess(userId: string, targetOrgId: string): Promise<void> {
  const isSuperAdmin = await userIdHasSuperAdmin(userId);
  if (isSuperAdmin) return;

  const accessibleIds = await getAccessibleOrgIds(userId);
  if (accessibleIds.includes(targetOrgId)) return;

  throw new OrgAccessError();
}

export async function getAccessibleOrgIds(userId: string): Promise<string[]> {
  const isSuperAdmin = await userIdHasSuperAdmin(userId);
  if (isSuperAdmin) {
    const allOrgUnits = await db.select({ id: orgUnits.id }).from(orgUnits);

    return allOrgUnits.map((r) => r.id);
  }

  const holdingIds = await getUserHoldingIds(userId);
  if (holdingIds.length === 0) return [];

  const userHoldingOrgUnitIds = await getOrgUnitIdsByHoldingIds(holdingIds);
  if (userHoldingOrgUnitIds.length === 0) return [];

  const closureRows = await db
    .select({ descendantId: orgUnitClosure.descendantId })
    .from(orgUnitClosure)
    .where(
      sql`${orgUnitClosure.ancestorId} IN ${sql.join(userHoldingOrgUnitIds.map((id) => sql`${id}`))}`
    );

  const allAccessible = new Set<string>();
  for (const row of closureRows) {
    allAccessible.add(row.descendantId);
  }

  return Array.from(allAccessible);
}
