import type { FastifyRequest, FastifyReply } from "fastify";
import { TiEinrichtungenService } from "../services/einrichtungen.js";

export async function registerTiEinrichtungenRoutes(fastify: any) {
  // GET /api/v1/ti/einrichtung — Get TI onboarding status for tenant
  fastify.get(
    "/api/v1/ti/einrichtung",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const svc = new TiEinrichtungenService(tenantId);
        const einrichtung = await svc.getOrCreate();
        return reply.code(200).send({ data: einrichtung });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "TI_EINRICHTUNG_ERROR",
            message: error instanceof Error ? error.message : "Fehler",
          },
        });
      }
    },
  );

  // PATCH /api/v1/ti/einrichtung — Update TI / KIM / SMC-B configuration
  fastify.patch(
    "/api/v1/ti/einrichtung",
    {
      onRequest: [fastify.authenticate],
      schema: { body: { type: "object" } },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const body = request.body as Record<string, unknown>;
        const svc = new TiEinrichtungenService(tenantId);
        const updated = await svc.update(body as any);
        return reply.code(200).send({ data: updated });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "TI_UPDATE_ERROR",
            message: error instanceof Error ? error.message : "Fehler",
          },
        });
      }
    },
  );

  // GET /api/v1/ti/smcb-antraege — List SMC-B applications
  fastify.get(
    "/api/v1/ti/smcb-antraege",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const svc = new TiEinrichtungenService(tenantId);
        const antraege = await svc.listSmcbAntraege();
        return reply.code(200).send({ data: antraege });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "SMCB_LIST_ERROR",
            message: error instanceof Error ? error.message : "Fehler",
          },
        });
      }
    },
  );

  // POST /api/v1/ti/smcb-antraege — Create SMC-B application
  fastify.post(
    "/api/v1/ti/smcb-antraege",
    {
      onRequest: [fastify.authenticate],
      schema: { body: { type: "object" } },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const body = request.body as any;
        const svc = new TiEinrichtungenService(tenantId);
        const antrag = await svc.createSmcbAntrag({
          anbieter: body.anbieter,
          einrichtungsname: body.einrichtungsname,
          ikNummer: body.ikNummer,
          ansprechpartnerName: body.ansprechpartnerName ?? null,
          ansprechpartnerEmail: body.ansprechpartnerEmail ?? null,
          ansprechpartnerTelefon: body.ansprechpartnerTelefon ?? null,
          notizen: body.notizen ?? null,
        });
        return reply.code(201).send({ data: antrag });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "SMCB_CREATE_ERROR",
            message: error instanceof Error ? error.message : "Fehler",
          },
        });
      }
    },
  );

  // PATCH /api/v1/ti/smcb-antraege/:id — Update SMC-B application status
  fastify.patch(
    "/api/v1/ti/smcb-antraege/:id",
    {
      onRequest: [fastify.authenticate],
      schema: { body: { type: "object" } },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const body = request.body as any;
        const svc = new TiEinrichtungenService(tenantId);
        const updated = await svc.updateSmcbAntrag(id, body);
        if (!updated) {
          return reply.code(404).send({
            error: { code: "NOT_FOUND", message: "Antrag nicht gefunden" },
          });
        }
        return reply.code(200).send({ data: updated });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "SMCB_UPDATE_ERROR",
            message: error instanceof Error ? error.message : "Fehler",
          },
        });
      }
    },
  );
}
