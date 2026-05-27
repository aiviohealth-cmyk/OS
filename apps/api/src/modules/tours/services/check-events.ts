import { asTenantId, createTenantDb } from "@aivio/db";
import { type CheckEvent, type NewCheckEvent, checkEvents } from "@aivio/db";
import { and, desc, eq } from "@aivio/db";

export class CheckEventsService {
  async createCheckEvent(
    tenantId: string,
    data: Omit<NewCheckEvent, "tenantId">
  ): Promise<CheckEvent> {
    const db = await createTenantDb(asTenantId(tenantId));
    const [event] = await db
      .insert(checkEvents)
      .values({ ...data, tenantId })
      .returning();
    return event;
  }

  async getLatestForVisit(
    tenantId: string,
    visitId: string,
    type: "check_in" | "check_out"
  ): Promise<CheckEvent | undefined> {
    const db = await createTenantDb(asTenantId(tenantId));
    const [event] = await db
      .select()
      .from(checkEvents)
      .where(
        and(
          eq(checkEvents.tenantId, tenantId),
          eq(checkEvents.visitId, visitId),
          eq(checkEvents.type, type)
        )
      )
      .orderBy(desc(checkEvents.createdAt))
      .limit(1);
    return event;
  }

  async listForVisit(tenantId: string, visitId: string): Promise<CheckEvent[]> {
    const db = await createTenantDb(asTenantId(tenantId));
    return db
      .select()
      .from(checkEvents)
      .where(and(eq(checkEvents.tenantId, tenantId), eq(checkEvents.visitId, visitId)))
      .orderBy(desc(checkEvents.createdAt));
  }
}

export const checkEventsService = new CheckEventsService();
