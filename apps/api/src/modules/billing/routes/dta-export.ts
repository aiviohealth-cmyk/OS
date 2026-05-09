import type { FastifyInstance } from "fastify";
import { dtaExportService } from "../services/dta-export.js";
import { billingClaimsService } from "../services/billing-claims.js";

export async function dtaExportRoutes(fastify: FastifyInstance) {
  // POST /v1/billing/claims/:id/export-dta
  fastify.post<{ Params: { id: string } }>(
    "/v1/billing/claims/:id/export-dta",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Generate and export DTA §302 file for a validated billing claim",
        tags: ["Billing"],
        params: {
          type: "object",
          properties: { id: { type: "string", format: "uuid" } },
        },
      },
    },
    async (request, reply) => {
      const tenantId = request.user?.tenantId;
      const tenantIK = request.user?.tenantIK; // Assumes tenant has an IK number in JWT

      if (!tenantId || !tenantIK) {
        return reply
          .status(401)
          .send({ error: "Unauthorized or missing tenant IK" });
      }

      try {
        // Verify claim exists and is validated
        const claim = await billingClaimsService.getClaim(
          tenantId,
          request.params.id,
        );
        if (!claim) {
          return reply.status(404).send({ error: "Claim not found" });
        }

        if (claim.status === "draft") {
          return reply
            .status(400)
            .send({ error: "Claim must be validated before export" });
        }

        // Generate DTA file
        const { file, fileName, content } = await dtaExportService.generateDTA(
          tenantId,
          request.params.id,
          tenantIK,
        );

        // Return file with headers for download
        reply.header("Content-Type", "text/plain; charset=utf-8");
        reply.header(
          "Content-Disposition",
          `attachment; filename="${fileName}"`,
        );
        reply.header("X-DTA-Checksum", file.checksum);
        reply.header("X-DTA-File-ID", file.id);

        return reply.send(content);
      } catch (error) {
        if ((error as Error).message.includes("not found")) {
          return reply.status(404).send({ error: "Claim or period not found" });
        }
        return reply.status(400).send({ error: String(error) });
      }
    },
  );
}
