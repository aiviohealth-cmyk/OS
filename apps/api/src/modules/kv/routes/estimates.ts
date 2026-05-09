// @ts-nocheck
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { EstimatesService } from "../services/estimates.js";
import { PdfGeneratorService } from "../services/pdf-generator.js";

const createEstimateSchema = z.object({
  patientId: z.string().uuid(),
  leistungsart: z.enum([
    "privatleistung",
    "sgb_xi_grundpflege",
    "sgb_xi_behandlungspflege",
    "sgb_xi_hauswirtschaft",
  ]),
  validFrom: z.string().date(),
  validTo: z.string().date(),
  notes: z.string().optional(),
  items: z
    .array(
      z.object({
        leistungskomplexId: z.string().uuid().optional(),
        description: z.string().min(1),
        unit: z
          .enum(["stunde", "einsatz", "monat", "einheit"])
          .default("einsatz"),
        priceCents: z.number().int().nonnegative(),
        frequency: z.enum(["daily", "weekly", "as_needed"]).default("weekly"),
        unitsPerPeriod: z.number().int().positive().default(1),
        position: z.number().int().nonnegative().default(0),
      }),
    )
    .min(1),
});

const updateEstimateSchema = z.object({
  validFrom: z.string().date().optional(),
  validTo: z.string().date().optional(),
  notes: z.string().optional(),
});

export async function estimatesRoutes(fastify: FastifyInstance) {
  // GET /v1/kv/estimates
  fastify.get(
    "/v1/kv/estimates",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { patientId, status, leistungsart, limit, offset } =
        request.query as Record<string, string>;
      const svc = new EstimatesService(tenantId);
      const results = await svc.list({
        patientId,
        status,
        leistungsart,
        limit: Number(limit) || 50,
        offset: Number(offset) || 0,
      });
      return reply.send(results);
    },
  );

  // POST /v1/kv/estimates
  fastify.post(
    "/v1/kv/estimates",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const data = createEstimateSchema.parse(request.body);
        const svc = new EstimatesService(tenantId);
        const estimate = await svc.create(data, request.user.userId);
        return reply.status(201).send(estimate);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // GET /v1/kv/estimates/:id
  fastify.get(
    "/v1/kv/estimates/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };
      const svc = new EstimatesService(tenantId);
      const estimate = await svc.getWithItems(id);
      if (!estimate) return reply.status(404).send({ error: "Not found" });
      return reply.send(estimate);
    },
  );

  // PATCH /v1/kv/estimates/:id
  fastify.patch(
    "/v1/kv/estimates/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const { id } = request.params as { id: string };
        const data = updateEstimateSchema.parse(request.body);
        const svc = new EstimatesService(tenantId);
        const updated = await svc.update(id, data);
        if (!updated) return reply.status(404).send({ error: "Not found" });
        return reply.send(updated);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    },
  );

  // DELETE /v1/kv/estimates/:id
  fastify.delete(
    "/v1/kv/estimates/:id",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };
      const svc = new EstimatesService(tenantId);
      await svc.softDelete(id);
      return reply.status(204).send();
    },
  );

  // POST /v1/kv/estimates/:id/send
  fastify.post(
    "/v1/kv/estimates/:id/send",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };
      const svc = new EstimatesService(tenantId);
      const updated = await svc.transition(id, "sent");
      if (!updated) return reply.status(404).send({ error: "Not found" });
      return reply.send(updated);
    },
  );

  // POST /v1/kv/estimates/:id/accept
  fastify.post(
    "/v1/kv/estimates/:id/accept",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };
      const svc = new EstimatesService(tenantId);
      const updated = await svc.transition(id, "accepted");
      if (!updated) return reply.status(404).send({ error: "Not found" });
      return reply.send(updated);
    },
  );

  // POST /v1/kv/estimates/:id/reject
  fastify.post(
    "/v1/kv/estimates/:id/reject",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };
      const svc = new EstimatesService(tenantId);
      const updated = await svc.transition(id, "rejected");
      if (!updated) return reply.status(404).send({ error: "Not found" });
      return reply.send(updated);
    },
  );

  // GET /v1/kv/estimates/:id/pdf
  fastify.get(
    "/v1/kv/estimates/:id/pdf",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };
      const estimateSvc = new EstimatesService(tenantId);
      const estimate = await estimateSvc.getWithItems(id);
      if (!estimate) return reply.status(404).send({ error: "Not found" });

      const pdfSvc = new PdfGeneratorService(tenantId);
      const buffer = await pdfSvc.generateEstimatePdf(estimate);

      reply.header("Content-Type", "application/pdf");
      reply.header(
        "Content-Disposition",
        `attachment; filename="KV-${estimate.estimateNumber}.pdf"`,
      );
      return reply.send(buffer);
    },
  );

  // POST /v1/kv/estimates/:id/email — KVA als PDF an Kostenträger senden
  fastify.post(
    "/v1/kv/estimates/:id/email",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { id } = request.params as { id: string };
      const estimateSvc = new EstimatesService(tenantId);
      const estimate = await estimateSvc.getWithItems(id);
      if (!estimate) return reply.status(404).send({ error: "Not found" });

      if (estimate.status !== "draft" && estimate.status !== "sent") {
        return reply.status(409).send({
          error:
            "KVA kann nur im Status 'draft' oder 'sent' per E-Mail versandt werden",
        });
      }

      const resendKey = process.env["RESEND_API_KEY"];
      if (!resendKey) {
        return reply.status(503).send({
          error: "E-Mail-Versand nicht konfiguriert (RESEND_API_KEY fehlt)",
        });
      }

      const pdfSvc = new PdfGeneratorService(tenantId);
      const pdfBuffer = await pdfSvc.generateEstimatePdf(estimate);

      // Resolve Kostenträger email from patient record
      const { db } = await import("@aivio/db");
      const { patients, kostentraeger } = await import("@aivio/db");
      const { eq, and } = await import("@aivio/db");

      const [row] = await db
        .select({
          ktContact: kostentraeger.contact,
          ktName: kostentraeger.name,
        })
        .from(patients)
        .innerJoin(
          kostentraeger,
          eq(patients.kostentraegerId, kostentraeger.id),
        )
        .where(
          and(
            eq(patients.id, estimate.patientId),
            eq(patients.tenantId, tenantId),
          ),
        );

      const recipientEmail = (row?.ktContact as any)?.email as
        | string
        | undefined;
      if (!recipientEmail) {
        return reply.status(422).send({
          error: "Kein E-Mail-Adresse für den Kostenträger hinterlegt",
        });
      }

      const emailPayload = {
        from: "KV-Versand <kv@aivio.health>",
        to: [recipientEmail],
        subject: `Kostenvoranschlag ${estimate.estimateNumber}`,
        html: `<p>Sehr geehrte Damen und Herren,</p><p>anbei erhalten Sie den Kostenvoranschlag <strong>${estimate.estimateNumber}</strong> (gültig ${estimate.validFrom} – ${estimate.validTo}).</p><p>Mit freundlichen Grüßen</p>`,
        attachments: [
          {
            filename: `KV-${estimate.estimateNumber}.pdf`,
            content: pdfBuffer.toString("base64"),
          },
        ],
      };

      const emailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(emailPayload),
      });

      if (!emailRes.ok) {
        const errText = await emailRes.text();
        return reply
          .status(502)
          .send({ error: `E-Mail-Versand fehlgeschlagen: ${errText}` });
      }

      await estimateSvc.transition(id, "sent");

      return reply.send({
        success: true,
        recipient: recipientEmail,
        estimateNumber: estimate.estimateNumber,
      });
    },
  );
}
