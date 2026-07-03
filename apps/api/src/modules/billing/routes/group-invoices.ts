// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { holdingsService } from "../../holdings/services/holdings.js";
import { groupInvoiceService } from "../services/group-invoice.js";

export async function groupInvoiceRoutes(fastify: FastifyInstance) {
  // POST /v1/billing/holding-invoices — generate Sammelrechnung
  fastify.post("/v1/billing/holding-invoices", {
    onRequest: [fastify.authenticate],
    schema: {
      description: "Generate a holding invoice (Sammelrechnung) for all tenants in the holding",
      tags: ["Billing", "GroupInvoices"],
      body: {
        type: "object",
        required: ["holdingId", "period"],
        properties: {
          holdingId: { type: "string" },
          period: { type: "string", pattern: "^\\d{4}-\\d{2}$" },
          tenantIds: { type: "array", items: { type: "string" } },
        },
      },
    },
    handler: async (request, reply) => {
      const user = request.user;
      if (!user) return reply.status(401).send({ error: "Unauthorized" });

      const { holdingId, period, tenantIds } = request.body as {
        holdingId: string;
        period: string;
        tenantIds?: string[];
      };

      const membership = await holdingsService.getUserMembership(user.id, holdingId);
      if (!membership?.roles.some((r) => ["group_admin", "admin"].includes(r))) {
        return reply.status(403).send({ error: "Requires group_admin role" });
      }

      const invoice = await groupInvoiceService.generate(
        holdingId,
        period as `${number}-${string}`,
        tenantIds
      );
      return reply.status(201).send(invoice);
    },
  });

  // GET /v1/billing/holding-invoices?holdingId=:id&period=YYYY-MM
  fastify.get<{ Querystring: { holdingId: string; period?: string } }>(
    "/v1/billing/holding-invoices",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List holding invoices for a holding",
        tags: ["Billing", "GroupInvoices"],
        querystring: {
          type: "object",
          required: ["holdingId"],
          properties: {
            holdingId: { type: "string" },
            period: { type: "string", pattern: "^\\d{4}-\\d{2}$" },
          },
        },
      },
      handler: async (request, reply) => {
        const user = request.user;
        if (!user) return reply.status(401).send({ error: "Unauthorized" });

        const { holdingId, period } = request.query;

        const membership = await holdingsService.getUserMembership(user.id, holdingId);
        if (!membership) return reply.status(403).send({ error: "Not a group member" });

        const invoices = await groupInvoiceService.list(holdingId, period);
        return reply.send(invoices);
      },
    }
  );

  // GET /v1/billing/group-invoices/:id
  fastify.get<{ Params: { id: string }; Querystring: { holdingId: string } }>(
    "/v1/billing/holding-invoices/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get a specific holding invoice",
        tags: ["Billing", "HoldingInvoices"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        querystring: {
          type: "object",
          required: ["holdingId"],
          properties: { holdingId: { type: "string" } },
        },
      },
      handler: async (request, reply) => {
        const user = request.user;
        if (!user) return reply.status(401).send({ error: "Unauthorized" });

        const { holdingId } = request.query;

        const membership = await holdingsService.getUserMembership(user.id, holdingId);

        const inv = await groupInvoiceService.getById(request.params.id, holdingId);
        if (!inv) return reply.status(404).send({ error: "Invoice not found" });
        return reply.send(inv);
      },
    }
  );

  // GET /v1/billing/holding-invoices/:id/pdf — PDF with sections per tenant
  fastify.get<{ Params: { id: string }; Querystring: { holdingId: string } }>(
    "/v1/billing/holding-invoices/:id/pdf",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Download PDF for a holding invoice",
        tags: ["Billing", "HoldingInvoices"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        querystring: {
          type: "object",
          required: ["holdingId"],
          properties: { holdingId: { type: "string" } },
        },
      },
      handler: async (request, reply) => {
        const user = request.user;
        if (!user) return reply.status(401).send({ error: "Unauthorized" });

        const { holdingId } = request.query;

        const membership = await holdingsService.getUserMembership(user.id, holdingId);
        if (!membership) return reply.status(403).send({ error: "Not a group member" });

        const inv = await groupInvoiceService.getById(request.params.id, holdingId);
        if (!inv) return reply.status(404).send({ error: "Invoice not found" });

        const pdf = await generateGroupInvoicePdf(inv);
        return reply
          .header("Content-Type", "application/pdf")
          .header("Content-Disposition", `attachment; filename="${inv.invoiceNumber}.pdf"`)
          .send(pdf);
      },
    }
  );
}

async function generateGroupInvoicePdf(inv: any): Promise<Buffer> {
  const billedTo = (inv.billedToAddress as Record<string, any>) ?? {};
  const lineItems: Array<{
    tenantName: string;
    description: string;
    totalCents: number;
  }> = billedTo.lineItems ?? [];

  const lines = lineItems
    .map(
      (li) =>
        `  Mandant: ${li.tenantName}\n  Leistung: ${li.description}\n  Betrag: EUR ${(li.totalCents / 100).toFixed(2)}\n`
    )
    .join("\n");

  const totalEur = (inv.totalCents / 100).toFixed(2);
  const content = [
    "SAMMELRECHNUNG",
    `Rechnungsnummer: ${inv.invoiceNumber}`,
    `Datum: ${inv.invoiceDate}`,
    `Periode: ${inv.period}`,
    "",
    "An:",
    `  ${billedTo.name ?? ""}`,
    `  ${billedTo.street ?? ""}`,
    `  ${billedTo.postalCode ?? ""} ${billedTo.city ?? ""}`,
    "",
    "Positionen:",
    lines,
    "",
    `Gesamtbetrag: EUR ${totalEur}`,
  ].join("\n");

  return Buffer.from(content, "utf-8");
}
