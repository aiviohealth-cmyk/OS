import { describe, it, expect } from "vitest";
import { SubscriptionService } from "../services/subscription.js";

describe("SubscriptionService.isAccessAllowed", () => {
  const svc = new SubscriptionService();
  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pastDate = new Date(Date.now() - 1000);

  it("allows active subscriptions", () => {
    expect(
      svc.isAccessAllowed({ subscriptionStatus: "active", trialEndsAt: null, gracePeriodEnd: null })
    ).toBe(true);
  });

  it("allows trialing tenants within trial window", () => {
    expect(
      svc.isAccessAllowed({
        subscriptionStatus: "trialing",
        trialEndsAt: futureDate,
        gracePeriodEnd: null,
      })
    ).toBe(true);
  });

  it("blocks trialing tenants whose trial has expired", () => {
    expect(
      svc.isAccessAllowed({
        subscriptionStatus: "trialing",
        trialEndsAt: pastDate,
        gracePeriodEnd: null,
      })
    ).toBe(false);
  });

  it("allows past_due tenants within grace period", () => {
    expect(
      svc.isAccessAllowed({
        subscriptionStatus: "past_due",
        trialEndsAt: null,
        gracePeriodEnd: futureDate,
      })
    ).toBe(true);
  });

  it("blocks past_due tenants whose grace period has expired", () => {
    expect(
      svc.isAccessAllowed({
        subscriptionStatus: "past_due",
        trialEndsAt: null,
        gracePeriodEnd: pastDate,
      })
    ).toBe(false);
  });

  it("blocks canceled subscriptions", () => {
    expect(
      svc.isAccessAllowed({
        subscriptionStatus: "canceled",
        trialEndsAt: null,
        gracePeriodEnd: null,
      })
    ).toBe(false);
  });

  it("blocks null subscription status", () => {
    expect(
      svc.isAccessAllowed({ subscriptionStatus: null, trialEndsAt: null, gracePeriodEnd: null })
    ).toBe(false);
  });

  it("blocks unpaid status", () => {
    expect(
      svc.isAccessAllowed({ subscriptionStatus: "unpaid", trialEndsAt: null, gracePeriodEnd: null })
    ).toBe(false);
  });
});
