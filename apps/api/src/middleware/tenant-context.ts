import { db } from "@orai/db";
import { userHoldingMemberships } from "@orai/db";
import { and, eq } from "@orai/db";

export class ForbiddenError extends Error {
  statusCode = 403;
  constructor(message = "Forbidden") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export async function setHoldingContext(holdingId: string, userId: string): Promise<void> {
  const rows = await db
    .select({ roles: userHoldingMemberships.roles })
    .from(userHoldingMemberships)
    .where(
      and(
        eq(userHoldingMemberships.userId, userId),
        eq(userHoldingMemberships.holdingId, holdingId)
      )
    )
    .limit(1);

  if (rows.length === 0) {
    throw new ForbiddenError("User is not a member of this holding");
  }

  await db.execute(`SET LOCAL app.current_holding_id = '${holdingId.replace(/'/g, "''")}'`);
}
