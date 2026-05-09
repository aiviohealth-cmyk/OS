import type { FastifyRequest, FastifyReply } from "fastify";
import { generatePatientPdf } from "../services/pdf-export.js";

export async function registerPdfExportRoutes(fastify: any) {
  fastify.get(
    "/api/v1/patients/:patientId/export/pdf",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };
        const { modules } = request.query as { modules?: string };

        const moduleList = modules
          ? modules.split(",")
          : ["vitals", "sis", "care-plan", "expert", "wounds"];

        const pdfBuffer = await generatePatientPdf(
          patientId,
          tenantId,
          moduleList,
        );

        reply.header("Content-Type", "application/pdf");
        reply.header(
          "Content-Disposition",
          `attachment; filename="patient-${patientId}.pdf"`,
        );

        return reply.send(pdfBuffer);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to generate PDF";
        if (message.toLowerCase().includes("not found")) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message,
            },
          });
        }
        return reply.code(400).send({
          error: {
            code: "PDF_EXPORT_ERROR",
            message,
          },
        });
      }
    },
  );
}
