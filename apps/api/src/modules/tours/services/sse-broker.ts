import type { FastifyReply } from "fastify";

export type TourLiveEventType =
  | "visit:checkin"
  | "visit:checkout"
  | "tour:status_changed"
  | "visit:assigned"
  | "visit:unassigned"
  | "tour:reordered";

export interface TourLiveEvent {
  type: TourLiveEventType;
  data: Record<string, unknown>;
}

// Per-tenant set of active SSE reply objects.
const subscribers = new Map<string, Set<FastifyReply>>();

export function addSubscriber(tenantId: string, reply: FastifyReply): void {
  if (!subscribers.has(tenantId)) {
    subscribers.set(tenantId, new Set());
  }
  subscribers.get(tenantId)!.add(reply);
}

export function removeSubscriber(tenantId: string, reply: FastifyReply): void {
  subscribers.get(tenantId)?.delete(reply);
}

export function broadcast(tenantId: string, event: TourLiveEvent): void {
  const tenantSubs = subscribers.get(tenantId);
  if (!tenantSubs || tenantSubs.size === 0) return;

  const payload = `event: ${event.type}\ndata: ${JSON.stringify(event.data)}\n\n`;

  for (const reply of tenantSubs) {
    try {
      reply.raw.write(payload);
    } catch {
      tenantSubs.delete(reply);
    }
  }
}

export function sendHeartbeat(tenantId: string): void {
  const tenantSubs = subscribers.get(tenantId);
  if (!tenantSubs || tenantSubs.size === 0) return;

  const ping = ": heartbeat\n\n";
  for (const reply of tenantSubs) {
    try {
      if (reply.raw.destroyed) {
        tenantSubs.delete(reply);
        continue;
      }
      reply.raw.write(ping);
    } catch {
      tenantSubs.delete(reply);
    }
  }
}

export function pruneStaleConnections(tenantId: string): void {
  const tenantSubs = subscribers.get(tenantId);
  if (!tenantSubs) return;

  for (const reply of tenantSubs) {
    if (reply.raw.destroyed) {
      tenantSubs.delete(reply);
    }
  }
}
