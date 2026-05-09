import { createHash } from "node:crypto";
import { db } from "@aivio/db";
import { trackingEvents } from "@aivio/db";
import { desc, eq, and, gte, lte, sql } from "@aivio/db";
import type { TrackingEventPayload } from "./types.js";

export class EventsService {
  /**
   * Ingest a single tracking event.
   * IP is hashed (SHA-256) before storage for DSGVO compliance.
   */
  async track(payload: TrackingEventPayload, rawIp?: string) {
    const ipHash = rawIp
      ? createHash("sha256").update(rawIp).digest("hex")
      : null;

    const result = await db
      .insert(trackingEvents)
      .values({
        tenantId: payload.tenantId ?? null,
        userId: payload.userId ?? null,
        sessionId: payload.sessionId ?? null,
        eventType: payload.eventType,
        properties: (payload.properties ?? {}) as any,
        schemaVersion: payload.schemaVersion ?? "1",
        source: payload.source ?? "api",
        ipHash,
        occurredAt: payload.occurredAt
          ? new Date(payload.occurredAt)
          : new Date(),
      } as any)
      .returning();

    return result[0];
  }

  /**
   * Batch-ingest multiple events in a single transaction.
   */
  async trackBatch(payloads: TrackingEventPayload[], rawIp?: string) {
    const ipHash = rawIp
      ? createHash("sha256").update(rawIp).digest("hex")
      : null;

    const rows = payloads.map((p) => ({
      tenantId: p.tenantId ?? null,
      userId: p.userId ?? null,
      sessionId: p.sessionId ?? null,
      eventType: p.eventType,
      properties: (p.properties ?? {}) as any,
      schemaVersion: p.schemaVersion ?? "1",
      source: p.source ?? "api",
      ipHash,
      occurredAt: p.occurredAt ? new Date(p.occurredAt) : new Date(),
    }));

    return db
      .insert(trackingEvents)
      .values(rows as any)
      .returning();
  }

  /**
   * Admin query: list events with optional filters and pagination.
   */
  async list(opts: {
    tenantId?: string;
    userId?: string;
    eventType?: string;
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
  }) {
    const page = opts.page ?? 1;
    const limit = Math.min(opts.limit ?? 100, 1000);
    const offset = (page - 1) * limit;

    const conditions: any[] = [];
    if (opts.tenantId)
      conditions.push(eq(trackingEvents.tenantId, opts.tenantId));
    if (opts.userId) conditions.push(eq(trackingEvents.userId, opts.userId));
    if (opts.eventType)
      conditions.push(eq(trackingEvents.eventType, opts.eventType));
    if (opts.from)
      conditions.push(gte(trackingEvents.occurredAt, new Date(opts.from)));
    if (opts.to)
      conditions.push(lte(trackingEvents.occurredAt, new Date(opts.to)));

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [data, countResult] = await Promise.all([
      db
        .select()
        .from(trackingEvents)
        .where(where)
        .orderBy(desc(trackingEvents.occurredAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`COUNT(*)` })
        .from(trackingEvents)
        .where(where),
    ]);

    return {
      data,
      total: Number(countResult[0]?.count ?? 0),
      page,
      limit,
    };
  }

  /**
   * Activation funnel summary: count of each event type in a time window.
   * Used by the CMO dashboard.
   */
  async funnelSummary(opts: { from: string; to: string; tenantId?: string }) {
    const conditions: any[] = [
      gte(trackingEvents.occurredAt, new Date(opts.from)),
      lte(trackingEvents.occurredAt, new Date(opts.to)),
    ];
    if (opts.tenantId)
      conditions.push(eq(trackingEvents.tenantId, opts.tenantId));

    const rows = await db
      .select({
        eventType: trackingEvents.eventType,
        count: sql<number>`COUNT(*)`,
      })
      .from(trackingEvents)
      .where(and(...conditions))
      .groupBy(trackingEvents.eventType)
      .orderBy(desc(sql`COUNT(*)`));

    return rows.map((r) => ({
      eventType: r.eventType,
      count: Number(r.count),
    }));
  }
}
