import { db, tenants, eq } from "@aivio/db";
import { getStripeClient } from "./stripe-client.js";

const GRACE_PERIOD_DAYS = 7;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TenantUpdate = Record<string, any>;

export type SubscriptionStatus =
  | "trial"
  | "active"
  | "past_due"
  | "canceled"
  | "suspended";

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

export interface SubscriptionPlan {
  id: string;
  name: string;
  interval: "monthly" | "annual";
  amountCents: number;
  currency: string;
}

export interface AvailablePlan {
  id: string;
  name: string;
  interval: "monthly" | "annual";
  amountCents: number;
  currency: "EUR";
  annualSavingsPercent?: number;
}

export function mapToFrontendStatus(
  dbStatus: string | null,
): SubscriptionStatus {
  switch (dbStatus) {
    case "active":
      return "active";
    case "trialing":
      return "trial";
    case "past_due":
      return "past_due";
    case "canceled":
      return "canceled";
    case "paused":
    case "unpaid":
      return "suspended";
    default:
      return "suspended";
  }
}

export class SubscriptionService {
  async getSubscription(tenantId: string): Promise<Subscription> {
    const stripe = getStripeClient();
    const [tenant] = await db
      .select()
      .from(tenants)
      .where(eq(tenants.id, tenantId))
      .limit(1);
    if (!tenant) throw new Error(`Tenant ${tenantId} not found`);

    const status = mapToFrontendStatus(tenant.subscriptionStatus);
    const now = Date.now();

    let trialDaysRemaining: number | null = null;
    if (tenant.subscriptionStatus === "trialing" && tenant.trialEndsAt) {
      trialDaysRemaining = Math.max(
        0,
        Math.ceil((tenant.trialEndsAt.getTime() - now) / 86400000),
      );
    }

    let plan: SubscriptionPlan | null = null;
    let cancelAtPeriodEnd = false;

    if (tenant.stripeSubscriptionId) {
      try {
        const stripeSub = await stripe.subscriptions.retrieve(
          tenant.stripeSubscriptionId,
          {
            expand: ["items.data.price"],
          },
        );
        cancelAtPeriodEnd = stripeSub.cancel_at_period_end;

        const item = stripeSub.items.data[0];
        if (item) {
          const price = item.price;
          const interval =
            price.recurring?.interval === "year" ? "annual" : "monthly";
          plan = {
            id: price.id,
            name: interval === "annual" ? "Jährlich" : "Monatlich",
            interval,
            amountCents: price.unit_amount ?? 0,
            currency: price.currency.toUpperCase(),
          };
        }
      } catch {
        // Stripe unreachable — return DB-only data without plan details
      }
    }

    return {
      id: tenant.stripeSubscriptionId ?? tenantId,
      status,
      plan,
      trialDaysRemaining,
      trialEndsAt: tenant.trialEndsAt?.toISOString() ?? null,
      currentPeriodEnd: tenant.currentPeriodEnd?.toISOString() ?? null,
      gracePeriodEndsAt: tenant.gracePeriodEnd?.toISOString() ?? null,
      cancelAtPeriodEnd,
    };
  }

  async getAvailablePlans(): Promise<AvailablePlan[]> {
    const stripe = getStripeClient();
    const monthlyPriceId = process.env["STRIPE_MONTHLY_PRICE_ID"];
    const annualPriceId = process.env["STRIPE_ANNUAL_PRICE_ID"];

    if (!monthlyPriceId || !annualPriceId) {
      throw new Error(
        "STRIPE_MONTHLY_PRICE_ID and STRIPE_ANNUAL_PRICE_ID must be set",
      );
    }

    const [monthlyPrice, annualPrice] = await Promise.all([
      stripe.prices.retrieve(monthlyPriceId),
      stripe.prices.retrieve(annualPriceId),
    ]);

    const monthlyAmountCents = monthlyPrice.unit_amount ?? 0;
    const annualAmountCents = annualPrice.unit_amount ?? 0;

    // Savings vs paying monthly for 12 months
    const annualSavingsPercent =
      monthlyAmountCents > 0
        ? Math.round((1 - annualAmountCents / (monthlyAmountCents * 12)) * 100)
        : undefined;

    return [
      {
        id: monthlyPrice.id,
        name: "Monatlich",
        interval: "monthly",
        amountCents: monthlyAmountCents,
        currency: "EUR",
      },
      {
        id: annualPrice.id,
        name: "Jährlich",
        interval: "annual",
        amountCents: annualAmountCents,
        currency: "EUR",
        ...(annualSavingsPercent !== undefined && annualSavingsPercent > 0
          ? { annualSavingsPercent }
          : {}),
      },
    ];
  }

  async getOrCreateCustomer(tenantId: string): Promise<string> {
    const stripe = getStripeClient();

    const [tenant] = await db
      .select()
      .from(tenants)
      .where(eq(tenants.id, tenantId))
      .limit(1);
    if (!tenant) throw new Error(`Tenant ${tenantId} not found`);

    if (tenant.stripeCustomerId) return tenant.stripeCustomerId;

    const customer = await stripe.customers.create({
      name: tenant.name,
      metadata: {
        tenantId,
        aivio_env: process.env["NODE_ENV"] ?? "production",
      },
    });

    await db
      .update(tenants)
      .set({
        stripeCustomerId: customer.id,
        updatedAt: new Date(),
      } as TenantUpdate)
      .where(eq(tenants.id, tenantId));

    return customer.id;
  }

  async createPaymentIntent(
    tenantId: string,
    priceId: string,
  ): Promise<{ clientSecret: string; subscriptionId: string }> {
    const stripe = getStripeClient();
    const customerId = await this.getOrCreateCustomer(tenantId);

    const subscription = await stripe.subscriptions.create({
      customer: customerId,
      items: [{ price: priceId }],
      payment_behavior: "default_incomplete",
      payment_settings: { save_default_payment_method: "on_subscription" },
      expand: ["latest_invoice.payment_intent"],
      metadata: { tenantId },
    });

    const invoice =
      subscription.latest_invoice as import("stripe").Stripe.Invoice;
    // @ts-ignore — payment_intent property renamed in newer Stripe SDK; runtime expand still works
    const paymentIntent =
      invoice?.payment_intent as import("stripe").Stripe.PaymentIntent;

    if (!paymentIntent?.client_secret) {
      throw new Error("Failed to get client_secret from payment intent");
    }

    await db
      .update(tenants)
      .set({
        stripeSubscriptionId: subscription.id,
        subscriptionStatus: "trialing",
        updatedAt: new Date(),
      } as TenantUpdate)
      .where(eq(tenants.id, tenantId));

    return {
      clientSecret: paymentIntent.client_secret,
      subscriptionId: subscription.id,
    };
  }

  async getBillingInfo(tenantId: string) {
    const [tenant] = await db
      .select()
      .from(tenants)
      .where(eq(tenants.id, tenantId))
      .limit(1);
    if (!tenant) throw new Error(`Tenant ${tenantId} not found`);

    return {
      subscriptionStatus: tenant.subscriptionStatus ?? "trialing",
      trialEndsAt: tenant.trialEndsAt?.toISOString() ?? null,
      currentPeriodEnd: tenant.currentPeriodEnd?.toISOString() ?? null,
      gracePeriodEnd: tenant.gracePeriodEnd?.toISOString() ?? null,
      hasActiveSubscription: this.isAccessAllowed(tenant),
    };
  }

  isAccessAllowed(tenant: {
    subscriptionStatus: string | null;
    trialEndsAt: Date | null;
    gracePeriodEnd: Date | null;
  }): boolean {
    const now = new Date();
    const status = tenant.subscriptionStatus;

    if (status === "active") return true;
    if (status === "trialing" && tenant.trialEndsAt && tenant.trialEndsAt > now)
      return true;
    if (
      status === "past_due" &&
      tenant.gracePeriodEnd &&
      tenant.gracePeriodEnd > now
    )
      return true;

    return false;
  }

  async applyGracePeriod(tenantId: string): Promise<void> {
    const end = new Date();
    end.setDate(end.getDate() + GRACE_PERIOD_DAYS);

    await db
      .update(tenants)
      .set({
        subscriptionStatus: "past_due",
        gracePeriodEnd: end,
        updatedAt: new Date(),
      } as TenantUpdate)
      .where(eq(tenants.id, tenantId));
  }

  async activateSubscription(
    tenantId: string,
    subscriptionId: string,
    currentPeriodEnd: Date,
  ): Promise<void> {
    await db
      .update(tenants)
      .set({
        stripeSubscriptionId: subscriptionId,
        subscriptionStatus: "active",
        currentPeriodEnd,
        gracePeriodEnd: null,
        updatedAt: new Date(),
      } as TenantUpdate)
      .where(eq(tenants.id, tenantId));
  }

  async cancelSubscription(tenantId: string): Promise<void> {
    await db
      .update(tenants)
      .set({
        subscriptionStatus: "canceled",
        gracePeriodEnd: null,
        updatedAt: new Date(),
      } as TenantUpdate)
      .where(eq(tenants.id, tenantId));
  }

  async createPortalSession(
    tenantId: string,
    returnUrl: string,
  ): Promise<{ url: string }> {
    const stripe = getStripeClient();
    const customerId = await this.getOrCreateCustomer(tenantId);

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });

    return { url: session.url };
  }

  async listInvoices(tenantId: string): Promise<Invoice[]> {
    const stripe = getStripeClient();
    const customerId = await this.getOrCreateCustomer(tenantId);

    const invoices = await stripe.invoices.list({
      customer: customerId,
      limit: 24,
    });

    return invoices.data.map((inv) => ({
      id: inv.id,
      number: inv.number ?? null,
      status: inv.status ?? null,
      amountDue: inv.amount_due,
      amountPaid: inv.amount_paid,
      currency: inv.currency,
      periodStart: new Date(inv.period_start * 1000).toISOString(),
      periodEnd: new Date(inv.period_end * 1000).toISOString(),
      hostedInvoiceUrl: inv.hosted_invoice_url ?? null,
      invoicePdfUrl: inv.invoice_pdf ?? null,
      createdAt: new Date(inv.created * 1000).toISOString(),
    }));
  }

  async getInvoicePdfUrl(tenantId: string, invoiceId: string): Promise<string> {
    const stripe = getStripeClient();
    const customerId = await this.getOrCreateCustomer(tenantId);

    const invoice = await stripe.invoices.retrieve(invoiceId);

    // Verify the invoice belongs to this tenant's customer
    if (invoice.customer !== customerId) {
      throw new ForbiddenError("Invoice does not belong to this tenant");
    }

    if (!invoice.invoice_pdf) {
      throw new Error("Invoice PDF not available");
    }

    return invoice.invoice_pdf;
  }
}

export interface Invoice {
  id: string;
  number: string | null;
  status: string | null;
  amountDue: number;
  amountPaid: number;
  currency: string;
  periodStart: string;
  periodEnd: string;
  hostedInvoiceUrl: string | null;
  invoicePdfUrl: string | null;
  createdAt: string;
}

export class ForbiddenError extends Error {
  readonly statusCode = 403;
  constructor(message: string) {
    super(message);
    this.name = "ForbiddenError";
  }
}

export const subscriptionService = new SubscriptionService();
