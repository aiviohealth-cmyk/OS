import type { FastifyRequest, FastifyReply } from "fastify";
import { db, tenants, eq } from "@aivio/db";
import { subscriptionService } from "../modules/stripe/services/subscription.js";

// Routes that are always accessible regardless of billing status.
const BILLING_EXEMPT_PREFIXES = [
  "/api/auth/",
  "/api/billing/",
  "/api/webhooks/",
  "/health",
  "/documentation",
];

function isExempt(url: string): boolean {
  return BILLING_EXEMPT_PREFIXES.some((prefix) => url.startsWith(prefix));
}

export async function requireActiveBilling(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  // Exempt routes never need a subscription check
  if (isExempt(request.url)) return;

  const tenantId = request.user?.tenantId;
  if (!tenantId) return; // auth middleware will already have rejected unauthenticated requests

  const [tenant] = await db
    .select({
      subscriptionStatus: tenants.subscriptionStatus,
      trialEndsAt: tenants.trialEndsAt,
      gracePeriodEnd: tenants.gracePeriodEnd,
    })
    .from(tenants)
    .where(eq(tenants.id, tenantId))
    .limit(1);

  if (!tenant) {
    return reply.status(403).send({ error: "Tenant not found" });
  }

  if (!subscriptionService.isAccessAllowed(tenant)) {
    return reply.status(402).send({
      error: "SubscriptionRequired",
      message:
        "Your subscription has expired. Please update your billing details.",
      subscriptionStatus: tenant.subscriptionStatus,
    });
  }
}
