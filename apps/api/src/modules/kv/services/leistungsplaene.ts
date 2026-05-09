// @ts-nocheck
import { db } from "@aivio/db";
import { leistungsplaene, leistungsplanPositionen } from "@aivio/db";
import { and, eq, isNull } from "@aivio/db";

export class LeistungsplanService {
  constructor(private tenantId: string) {}

  async getLeistungsplanById(id: string) {
    const [plan] = await db
      .select()
      .from(leistungsplaene)
      .where(
        and(
          eq(leistungsplaene.id, id),
          eq(leistungsplaene.tenantId, this.tenantId),
          isNull(leistungsplaene.deletedAt),
        ),
      );

    if (!plan) return null;

    const positionen = await db
      .select()
      .from(leistungsplanPositionen)
      .where(
        and(
          eq(leistungsplanPositionen.planId, id),
          isNull(leistungsplanPositionen.deletedAt),
        ),
      )
      .orderBy(leistungsplanPositionen.position);

    return { ...plan, positionen };
  }
}
