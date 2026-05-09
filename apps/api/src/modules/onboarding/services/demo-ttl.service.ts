import { db, tenants, eq, and, isNull, lte, sql } from "@aivio/db";

const ARCHIVE_INTERVAL_MS = 60 * 60 * 1000; // run every hour

export async function archiveExpiredDemoTenants(): Promise<number> {
  const now = new Date();

  const result = await db
    .update(tenants)
    .set({
      active: false,
      archivedAt: now,
      updatedAt: now,
    } as any)
    .where(
      and(
        eq((tenants as any).type, "demo"),
        isNull((tenants as any).archivedAt),
        lte((tenants as any).demoExpiresAt, sql`now()`),
      ),
    )
    .returning({ id: tenants.id });

  return result.length;
}

export function startDemoTtlCron(log: {
  info: (msg: string) => void;
  error: (msg: string, err?: unknown) => void;
}): NodeJS.Timeout {
  return setInterval(async () => {
    try {
      const archived = await archiveExpiredDemoTenants();
      if (archived > 0) {
        log.info(`[demo-ttl] Archived ${archived} expired demo tenant(s)`);
      }
    } catch (err) {
      log.error("[demo-ttl] Failed to archive expired demo tenants", err);
    }
  }, ARCHIVE_INTERVAL_MS);
}
