import { db, tenants, eq } from "@aivio/db";
import { getStripeClient } from "./stripe-client.js";

const GRACE_PERIOD_DAYS = 7;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TenantUpdate = Record<string, any>;

export class SubscriptionService {
  async getOrCreateCustomer(tenantId: string): Promise<string> {
    const stripe = getStripeClient();

    const [tenant] = await db.select().from(tenants).where(eq(tenants.id, tenantId)).limit(1);
    if (!tenant) throw new Error(`Tenant ${tenantId} not found`);

    if (tenant.stripeCustomerId) return tenant.stripeCustomerId;

    const customer = await stripe.customers.create({
      name: tenant.name,
      metadata: { tenantId, aivio_env: process.env["NODE_ENV"] ?? "production" },
    });

    await db
      .update(tenants)
      .set({ stripeCustomerId: customer.id, updatedAt: new Date() } as TenantUpdate)
      .where(eq(tenants.id, tenantId));

    return customer.id;
  }

  async createPaymentIntent(
    tenantId: string,
    priceId: string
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

    const invoice = subscription.latest_invoice as import("stripe").Stripe.Invoice;
    const paymentIntent = invoice?.payment_intent as import("stripe").Stripe.PaymentIntent;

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

    return { clientSecret: paymentIntent.client_secret, subscriptionId: subscription.id };
  }

  async getBillingInfo(tenantId: string) {
    const [tenant] = await db.select().from(tenants).where(eq(tenants.id, tenantId)).limit(1);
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
    if (status === "trialing" && tenant.trialEndsAt && tenant.trialEndsAt > now) return true;
    if (status === "past_due" && tenant.gracePeriodEnd && tenant.gracePeriodEnd > now) return true;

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
    currentPeriodEnd: Date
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

  async createPortalSession(tenantId: string, returnUrl: string): Promise<{ url: string }> {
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
