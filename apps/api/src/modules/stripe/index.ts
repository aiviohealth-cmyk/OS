import type { FastifyInstance } from "fastify";
import { billingRoutes } from "./routes/billing.js";
import { registerWebhookRoute } from "./routes/webhook.js";

export async function registerStripeModule(
  fastify: FastifyInstance,
): Promise<void> {
  // Authenticated billing endpoints (/api/billing/*)
  await fastify.register(async (instance) => {
    await billingRoutes(instance);
  });

  // Webhook endpoint in an isolated scope.
  // The scope overrides the JSON content-type parser to preserve the raw Buffer
  // on request.rawBody before handing the parsed object to Fastify — required
  // by stripe.webhooks.constructEvent() for HMAC-SHA256 signature verification.
  await fastify.register(async (instance) => {
    instance.addContentTypeParser(
      "application/json",
      { parseAs: "buffer" },
      (req, body: Buffer, done) => {
        (req as any).rawBody = body;
        try {
          done(null, JSON.parse(body.toString("utf8")));
        } catch (err) {
          done(err as Error, undefined);
        }
      },
    );

    await registerWebhookRoute(instance);
  });

  console.log("✅ Stripe module registered");
}
