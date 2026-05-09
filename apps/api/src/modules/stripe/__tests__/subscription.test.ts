import { describe, it, expect } from "vitest";
import {
  SubscriptionService,
  mapToFrontendStatus,
} from "../services/subscription.js";

describe("SubscriptionService.isAccessAllowed", () => {
  const svc = new SubscriptionService();
  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pastDate = new Date(Date.now() - 1000);

  it("allows active subscriptions", () => {
    expect(
      svc.isAccessAllowed({
        subscriptionStatus: "active",
        trialEndsAt: null,
        gracePeriodEnd: null,
      }),
    ).toBe(true);
  });

  it("allows trialing tenants within trial window", () => {
    expect(
      svc.isAccessAllowed({
        subscriptionStatus: "trialing",
        trialEndsAt: futureDate,
        gracePeriodEnd: null,
      }),
    ).toBe(true);
  });

  it("blocks trialing tenants whose trial has expired", () => {
    expect(
      svc.isAccessAllowed({
        subscriptionStatus: "trialing",
        trialEndsAt: pastDate,
        gracePeriodEnd: null,
      }),
    ).toBe(false);
  });

  it("allows past_due tenants within grace period", () => {
    expect(
      svc.isAccessAllowed({
        subscriptionStatus: "past_due",
        trialEndsAt: null,
        gracePeriodEnd: futureDate,
      }),
    ).toBe(true);
  });

  it("blocks past_due tenants whose grace period has expired", () => {
    expect(
      svc.isAccessAllowed({
        subscriptionStatus: "past_due",
        trialEndsAt: null,
        gracePeriodEnd: pastDate,
      }),
    ).toBe(false);
  });

  it("blocks canceled subscriptions", () => {
    expect(
      svc.isAccessAllowed({
        subscriptionStatus: "canceled",
        trialEndsAt: null,
        gracePeriodEnd: null,
      }),
    ).toBe(false);
  });

  it("blocks null subscription status", () => {
    expect(
      svc.isAccessAllowed({
        subscriptionStatus: null,
        trialEndsAt: null,
        gracePeriodEnd: null,
      }),
    ).toBe(false);
  });

  it("blocks unpaid status", () => {
    expect(
      svc.isAccessAllowed({
        subscriptionStatus: "unpaid",
        trialEndsAt: null,
        gracePeriodEnd: null,
      }),
    ).toBe(false);
  });
});

describe("mapToFrontendStatus", () => {
  it("maps trialing to trial", () => {
    expect(mapToFrontendStatus("trialing")).toBe("trial");
  });

  it("maps active to active", () => {
    expect(mapToFrontendStatus("active")).toBe("active");
  });

  it("maps past_due to past_due", () => {
    expect(mapToFrontendStatus("past_due")).toBe("past_due");
  });

  it("maps canceled to canceled", () => {
    expect(mapToFrontendStatus("canceled")).toBe("canceled");
  });

  it("maps paused to suspended", () => {
    expect(mapToFrontendStatus("paused")).toBe("suspended");
  });

  it("maps unpaid to suspended", () => {
    expect(mapToFrontendStatus("unpaid")).toBe("suspended");
  });

  it("maps null to suspended", () => {
    expect(mapToFrontendStatus(null)).toBe("suspended");
  });

  it("maps unknown value to suspended", () => {
    expect(mapToFrontendStatus("something_else")).toBe("suspended");
  });
});
