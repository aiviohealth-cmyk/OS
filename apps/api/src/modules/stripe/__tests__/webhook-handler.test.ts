import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock @aivio/db to avoid real DB calls in unit tests
vi.mock("@aivio/db", () => ({
  db: {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue([]),
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    onConflictDoNothing: vi.fn().mockResolvedValue(undefined),
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
  },
  stripeWebhookEvents: {},
  tenants: {},
  eq: vi.fn(),
}));

vi.mock("../services/subscription.js", () => ({
  subscriptionService: {
    activateSubscription: vi.fn().mockResolvedValue(undefined),
    applyGracePeriod: vi.fn().mockResolvedValue(undefined),
    cancelSubscription: vi.fn().mockResolvedValue(undefined),
  },
}));

import { handleStripeEvent } from "../services/webhook-handler.js";
import { subscriptionService } from "../services/subscription.js";
import { db } from "@aivio/db";

const baseEvent = {
  id: "evt_test_123",
  object: "event" as const,
  api_version: "2025-04-30.basil" as any,
  created: Date.now() / 1000,
  livemode: false,
  pending_webhooks: 0,
  request: null,
};

function mockDbSelectEmpty() {
  const chain = {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue([]),
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    onConflictDoNothing: vi.fn().mockResolvedValue(undefined),
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
  };
  Object.assign(db, chain);
}

describe("handleStripeEvent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDbSelectEmpty();
  });

  it("skips unhandled event types without error", async () => {
    const event = {
      ...baseEvent,
      type: "charge.succeeded" as any,
      data: { object: {} },
    };
    await expect(handleStripeEvent(event as any)).resolves.toBeUndefined();
  });

  it("skips already-processed events", async () => {
    (db as any).limit = vi
      .fn()
      .mockResolvedValue([{ id: "evt_test_123", processed: true }]);
    const event = {
      ...baseEvent,
      type: "invoice.payment_failed" as any,
      data: { object: { subscription: "sub_1" } },
    };
    await handleStripeEvent(event as any);
    expect(subscriptionService.applyGracePeriod).not.toHaveBeenCalled();
  });

  it("calls activateSubscription for active subscription.updated", async () => {
    const sub = {
      id: "sub_1",
      status: "active",
      metadata: { tenantId: "tenant_1" },
      current_period_end: Math.floor(Date.now() / 1000) + 86400,
    };
    const event = {
      ...baseEvent,
      type: "customer.subscription.updated" as any,
      data: { object: sub },
    };
    await handleStripeEvent(event as any);
    expect(subscriptionService.activateSubscription).toHaveBeenCalledWith(
      "tenant_1",
      "sub_1",
      expect.any(Date),
    );
  });

  it("calls applyGracePeriod for past_due subscription", async () => {
    const sub = {
      id: "sub_1",
      status: "past_due",
      metadata: { tenantId: "tenant_1" },
    };
    const event = {
      ...baseEvent,
      type: "customer.subscription.updated" as any,
      data: { object: sub },
    };
    await handleStripeEvent(event as any);
    expect(subscriptionService.applyGracePeriod).toHaveBeenCalledWith(
      "tenant_1",
    );
  });

  it("calls cancelSubscription for subscription.deleted", async () => {
    const sub = {
      id: "sub_1",
      status: "canceled",
      metadata: { tenantId: "tenant_1" },
    };
    const event = {
      ...baseEvent,
      type: "customer.subscription.deleted" as any,
      data: { object: sub },
    };
    await handleStripeEvent(event as any);
    expect(subscriptionService.cancelSubscription).toHaveBeenCalledWith(
      "tenant_1",
    );
  });
});
