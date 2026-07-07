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

interface SubscriberInfo {
  reply: FastifyReply;
  failedAttempts: number;
  lastSuccessfulWrite: number;
}

const MAX_FAILED_ATTEMPTS = 3;
const SUBSCRIBER_TIMEOUT_MS = 90_000;

const subscribers = new Map<string, Set<SubscriberInfo>>();

export function addSubscriber(tenantId: string, reply: FastifyReply): void {
  if (!subscribers.has(tenantId)) {
    subscribers.set(tenantId, new Set());
  }
  subscribers.get(tenantId)!.add({
    reply,
    failedAttempts: 0,
    lastSuccessfulWrite: Date.now(),
  });
}

export function removeSubscriber(tenantId: string, reply: FastifyReply): void {
  const tenantSubs = subscribers.get(tenantId);
  if (!tenantSubs) return;

  for (const sub of tenantSubs) {
    if (sub.reply === reply) {
      tenantSubs.delete(sub);
      break;
    }
  }
}

function cleanupZombies(tenantId: string): void {
  const tenantSubs = subscribers.get(tenantId);
  if (!tenantSubs || tenantSubs.size === 0) return;

  const now = Date.now();
  const toRemove: SubscriberInfo[] = [];

  for (const sub of tenantSubs) {
    const isZombie =
      sub.failedAttempts >= MAX_FAILED_ATTEMPTS ||
      now - sub.lastSuccessfulWrite > SUBSCRIBER_TIMEOUT_MS;

    if (isZombie) {
      toRemove.push(sub);
    }
  }

  for (const sub of toRemove) {
    tenantSubs.delete(sub);
  }
}

export function broadcast(tenantId: string, event: TourLiveEvent): void {
  const tenantSubs = subscribers.get(tenantId);
  if (!tenantSubs || tenantSubs.size === 0) return;

  const payload = `event: ${event.type}\ndata: ${JSON.stringify(event.data)}\n\n`;

  for (const sub of tenantSubs) {
    try {
      const written = sub.reply.raw.write(payload);
      if (written === false) {
        sub.failedAttempts++;
      } else {
        sub.failedAttempts = 0;
        sub.lastSuccessfulWrite = Date.now();
      }
    } catch {
      sub.failedAttempts++;
    }
  }

  cleanupZombies(tenantId);
}

export function sendHeartbeat(tenantId: string): void {
  const tenantSubs = subscribers.get(tenantId);
  if (!tenantSubs || tenantSubs.size === 0) return;

  const ping = ": heartbeat\n\n";

  for (const sub of tenantSubs) {
    try {
      const written = sub.reply.raw.write(ping);
      if (written === false) {
        sub.failedAttempts++;
      } else {
        sub.failedAttempts = 0;
        sub.lastSuccessfulWrite = Date.now();
      }
    } catch {
      sub.failedAttempts++;
    }
  }

  cleanupZombies(tenantId);
}

export function pruneStaleConnections(tenantId: string): void {
  const tenantSubs = subscribers.get(tenantId);
  if (!tenantSubs) return;

  for (const sub of tenantSubs) {
    if (sub.reply.raw.destroyed) {
      tenantSubs.delete(sub);
    }
  }
}
