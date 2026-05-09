// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { groupInvoiceService } from "../services/group-invoice.js";
import { tenantGroupsService } from "../../tenant-groups/services/tenant-groups.js";

export async function groupInvoiceRoutes(fastify: FastifyInstance) {
  // POST /v1/billing/group-invoices — generate Sammelrechnung
  fastify.post("/v1/billing/group-invoices", {
    onRequest: [fastify.authenticate],
    schema: {
      description:
        "Generate a group invoice (Sammelrechnung) for all tenants in the group",
      tags: ["Billing", "GroupInvoices"],
      body: {
        type: "object",
        required: ["groupId", "period"],
        properties: {
          groupId: { type: "string" },
          period: { type: "string", pattern: "^\\d{4}-\\d{2}$" },
          tenantIds: { type: "array", items: { type: "string" } },
        },
      },
    },
    handler: async (request, reply) => {
      const user = request.user;
      if (!user) return reply.status(401).send({ error: "Unauthorized" });

      const { groupId, period, tenantIds } = request.body as {
        groupId: string;
        period: string;
        tenantIds?: string[];
      };

      const membership = await tenantGroupsService.getUserMembership(
        user.id,
        groupId,
      );
      if (
        !membership ||
        !membership.roles.some((r) => ["group_admin", "admin"].includes(r))
      ) {
        return reply.status(403).send({ error: "Requires group_admin role" });
      }

      const invoice = await groupInvoiceService.generate(
        groupId,
        period as `${number}-${string}`,
        tenantIds,
      );
      return reply.status(201).send(invoice);
    },
  });

  // GET /v1/billing/group-invoices?groupId=:id&period=YYYY-MM
  fastify.get<{ Querystring: { groupId: string; period?: string } }>(
    "/v1/billing/group-invoices",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List group invoices for a group",
        tags: ["Billing", "GroupInvoices"],
        querystring: {
          type: "object",
          required: ["groupId"],
          properties: {
            groupId: { type: "string" },
            period: { type: "string", pattern: "^\\d{4}-\\d{2}$" },
          },
        },
      },
      handler: async (request, reply) => {
        const user = request.user;
        if (!user) return reply.status(401).send({ error: "Unauthorized" });

        const { groupId, period } = request.query;

        const membership = await tenantGroupsService.getUserMembership(
          user.id,
          groupId,
        );
        if (!membership)
          return reply.status(403).send({ error: "Not a group member" });

        const invoices = await groupInvoiceService.list(groupId, period);
        return reply.send(invoices);
      },
    },
  );

  // GET /v1/billing/group-invoices/:id
  fastify.get<{ Params: { id: string }; Querystring: { groupId: string } }>(
    "/v1/billing/group-invoices/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get a specific group invoice",
        tags: ["Billing", "GroupInvoices"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        querystring: {
          type: "object",
          required: ["groupId"],
          properties: { groupId: { type: "string" } },
        },
      },
      handler: async (request, reply) => {
        const user = request.user;
        if (!user) return reply.status(401).send({ error: "Unauthorized" });

        const { groupId } = request.query;

        const membership = await tenantGroupsService.getUserMembership(
          user.id,
          groupId,
        );
        if (!membership)
          return reply.status(403).send({ error: "Not a group member" });

        const inv = await groupInvoiceService.getById(
          request.params.id,
          groupId,
        );
        if (!inv) return reply.status(404).send({ error: "Invoice not found" });
        return reply.send(inv);
      },
    },
  );

  // GET /v1/billing/group-invoices/:id/pdf — PDF with sections per tenant
  fastify.get<{ Params: { id: string }; Querystring: { groupId: string } }>(
    "/v1/billing/group-invoices/:id/pdf",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Download PDF for a group invoice",
        tags: ["Billing", "GroupInvoices"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        querystring: {
          type: "object",
          required: ["groupId"],
          properties: { groupId: { type: "string" } },
        },
      },
      handler: async (request, reply) => {
        const user = request.user;
        if (!user) return reply.status(401).send({ error: "Unauthorized" });

        const { groupId } = request.query;

        const membership = await tenantGroupsService.getUserMembership(
          user.id,
          groupId,
        );
        if (!membership)
          return reply.status(403).send({ error: "Not a group member" });

        const inv = await groupInvoiceService.getById(
          request.params.id,
          groupId,
        );
        if (!inv) return reply.status(404).send({ error: "Invoice not found" });

        const pdf = await generateGroupInvoicePdf(inv);
        return reply
          .header("Content-Type", "application/pdf")
          .header(
            "Content-Disposition",
            `attachment; filename="${inv.invoiceNumber}.pdf"`,
          )
          .send(pdf);
      },
    },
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
        `  Mandant: ${li.tenantName}\n  Leistung: ${li.description}\n  Betrag: EUR ${(li.totalCents / 100).toFixed(2)}\n`,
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
