import { db } from "@aivio/db";
import { userGroupMemberships } from "@aivio/db";
import { eq, and } from "@aivio/db";

export class ForbiddenError extends Error {
  statusCode = 403;
  constructor(message = "Forbidden") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export async function setGroupContext(
  groupId: string,
  userId: string,
): Promise<void> {
  const rows = await db
    .select({ roles: userGroupMemberships.roles })
    .from(userGroupMemberships)
    .where(
      and(
        eq(userGroupMemberships.userId, userId),
        eq(userGroupMemberships.groupId, groupId),
      ),
    )
    .limit(1);

  if (rows.length === 0) {
    throw new ForbiddenError("User is not a member of this group");
  }

  await db.execute(
    `SET LOCAL app.current_group_id = '${groupId.replace(/'/g, "''")}'`,
  );
}
