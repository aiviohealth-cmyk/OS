import type { FastifyReply, FastifyRequest } from "fastify";
import { generateLetterPdf } from "../services/letter-export.js";

export async function registerLetterExportRoutes(fastify: any) {
  fastify.post(
    "/api/v1/letters/generate",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { salutation, firstName, lastName, subject, content, closing, date } =
          request.body as {
            salutation: string;
            firstName: string;
            lastName: string;
            subject?: string;
            content: string;
            closing?: string;
            date?: string;
          };

        const pdfBuffer = await generateLetterPdf(
          {
            salutation,
            firstName,
            lastName,
            subject,
            content,
            closing,
            date,
          },
          tenantId
        );

        reply.header("Content-Type", "application/pdf");
        reply.header(
          "Content-Disposition",
          `attachment; filename="letter-${lastName.replace(/\s+/g, "_")}.pdf"`
        );

        return reply.send(pdfBuffer);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to generate letter PDF";
        return reply.code(400).send({
          error: {
            code: "PDF_EXPORT_ERROR",
            message,
          },
        });
      }
    }
  );
}
