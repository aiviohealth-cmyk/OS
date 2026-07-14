import type { FastifyReply, FastifyRequest } from "fastify";
import {
  createTenantDb,
  employeeDocuments,
  employeeQualificationDocuments,
  employeeQualifications,
  qualifications,
} from "@orai/db";
import { and, eq, isNull } from "@orai/db";

function requireAdminOrCoordinator(user: any): boolean {
  return ["admin", "coordinator"].includes(user.role);
}

export async function registerEmployeeDocumentsMergedRoutes(fastify: any) {
  // GET /api/v1/staff/:staffId/all-documents — merged view of all documents
  fastify.get(
    "/api/v1/staff/:staffId/all-documents",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as any;
      const { staffId } = request.params as { staffId: string };
      const tenantId = user.tenantId;

      if (!requireAdminOrCoordinator(user)) {
        return reply.code(403).send({
          error: { code: "FORBIDDEN", message: "Insufficient role" },
        });
      }

      try {
        const db = await createTenantDb(tenantId);

        const personalakteRows = await db
          .select()
          .from(employeeDocuments)
          .where(
            and(
              eq(employeeDocuments.tenantId, tenantId),
              eq(employeeDocuments.staffId, staffId),
              isNull(employeeDocuments.supersededAt)
            )
          )
          .orderBy(employeeDocuments.createdAt);

        const qualDocsRows = await db
          .select({
            id: employeeQualificationDocuments.id,
            storageKey: employeeQualificationDocuments.storageKey,
            filename: employeeQualificationDocuments.filename,
            mimetype: employeeQualificationDocuments.mimetype,
            uploadedAt: employeeQualificationDocuments.uploadedAt,
            assignmentId: employeeQualifications.id,
            qualificationId: employeeQualifications.qualificationId,
            qualificationName: qualifications.name,
          })
          .from(employeeQualificationDocuments)
          .innerJoin(
            employeeQualifications,
            eq(employeeQualificationDocuments.employeeQualificationId, employeeQualifications.id)
          )
          .innerJoin(qualifications, eq(employeeQualifications.qualificationId, qualifications.id))
          .where(
            and(
              eq(employeeQualifications.staffId, staffId),
              eq(employeeQualifications.tenantId, tenantId)
            )
          )
          .orderBy(employeeQualificationDocuments.uploadedAt);

        const personalakteItems = personalakteRows.map((doc: any) => ({
          kind: "personalakte" as const,
          id: doc.id,
          documentType: doc.documentType,
          fileName: doc.fileName,
          mimeType: doc.mimeType,
          sizeBytes: doc.sizeBytes,
          versionNumber: doc.versionNumber,
          uploadedAt: doc.createdAt,
          storageKey: doc.storageKey,
        }));

        const qualNachweisItems = qualDocsRows.map((doc: any) => ({
          kind: "qualifikation_nachweis" as const,
          id: doc.id,
          assignmentId: doc.assignmentId,
          qualificationId: doc.qualificationId,
          qualificationName: doc.qualificationName,
          filename: doc.filename,
          mimetype: doc.mimetype,
          uploadedAt: doc.uploadedAt,
          storageKey: doc.storageKey,
        }));

        const data = [...personalakteItems, ...qualNachweisItems].sort(
          (a, b) => new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime()
        );

        return reply.code(200).send({ data });
      } catch (error) {
        return reply.code(500).send({
          error: {
            code: "SERVER_ERROR",
            message: error instanceof Error ? error.message : "Failed to fetch documents",
          },
        });
      }
    }
  );
}
