// @ts-nocheck
// Stub — full implementation pending GRAAAAAA-733 merge
import { db } from "@aivio/db";

export class DunningService {
  async runDailyDunningJob(_tenantId: string): Promise<{ processed: number }> {
    return { processed: 0 };
  }
}

export const dunningService = new DunningService();
