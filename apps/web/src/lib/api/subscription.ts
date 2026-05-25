import { apiClient } from "./client";

export type SubscriptionStatus = "trial" | "active" | "past_due" | "canceled" | "suspended";
export type PlanInterval = "monthly" | "annual";

export interface SubscriptionPlan {
  id: string;
  name: string;
  interval: PlanInterval;
  amountCents: number;
  currency: "EUR";
}

export interface Subscription {
  id: string;
  status: SubscriptionStatus;
  plan: SubscriptionPlan | null;
  trialDaysRemaining: number | null;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  gracePeriodEndsAt: string | null;
  cancelAtPeriodEnd: boolean;
}

export interface Invoice {
  id: string;
  date: string;
  amountCents: number;
  currency: "EUR";
  status: "paid" | "open" | "void" | "uncollectible";
  pdfUrl: string | null;
}

export interface PaymentMethod {
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
}

export interface BillingInfo {
  subscription: Subscription;
  invoices: Invoice[];
  paymentMethod: PaymentMethod | null;
  portalUrl: string | null;
}

export interface CreatePaymentIntentRequest {
  planId: string;
}

export interface CreatePaymentIntentResponse {
  clientSecret: string;
  publishableKey: string;
}

export interface AvailablePlan {
  id: string;
  name: string;
  interval: PlanInterval;
  amountCents: number;
  currency: "EUR";
  annualSavingsPercent?: number;
}

class SubscriptionClient {
  // Use native fetch for Next.js internal billing routes (cookie-based session, not JWT)
  private async fetchBilling<T>(path: string): Promise<T> {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`Billing request failed: ${res.status}`);
    return res.json() as Promise<T>;
  }

  async getSubscription(): Promise<Subscription> {
    return this.fetchBilling<Subscription>("/api/billing/subscription");
  }

  async getBillingInfo(): Promise<BillingInfo> {
    return this.fetchBilling<BillingInfo>("/api/billing/info");
  }

  async getAvailablePlans(): Promise<AvailablePlan[]> {
    return this.fetchBilling<AvailablePlan[]>("/api/billing/plans");
  }

  async createPaymentIntent(
    data: CreatePaymentIntentRequest
  ): Promise<CreatePaymentIntentResponse> {
    return apiClient.post<CreatePaymentIntentResponse>("/api/billing/payment-intent", data);
  }

  async getPortalUrl(): Promise<{ url: string }> {
    return apiClient.post<{ url: string }>("/api/billing/portal", {});
  }
}

export const subscriptionClient = new SubscriptionClient();

export function formatEUR(amountCents: number): string {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(amountCents / 100);
}
