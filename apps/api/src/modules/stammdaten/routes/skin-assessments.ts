import type { FastifyRequest, FastifyReply } from "fastify";
import { eq, and, desc } from "drizzle-orm";
import { db, skinAssessments, skinPhotos, caregiverEducation } from "@aivio/db";
import type { NewSkinAssessment, NewSkinPhoto, NewCaregiverEducation } from "@aivio/db";

export async function registerSkinAssessmentsRoutes(fastify: any) {
  const basePath = "/api/v1/stammdaten/patients/:patientId/skin-assessments";

  // GET /patients/:patientId/skin-assessments
  fastify.get(
    basePath,
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List skin assessments for a patient",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: {
            patientId: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };

        const assessments = await db
          .select()
          .from(skinAssessments)
          .where(
            and(eq(skinAssessments.tenantId, tenantId), eq(skinAssessments.patientId, patientId))
          )
          .orderBy(desc(skinAssessments.assessmentDate));

        return reply.code(200).send({
          data: assessments,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "LIST_ERROR",
            message: error instanceof Error ? error.message : "Failed to list skin assessments",
          },
        });
      }
    }
  );

  // POST /patients/:patientId/skin-assessments
  fastify.post(
    basePath,
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create a new skin assessment",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: {
            patientId: { type: "string" },
          },
        },
        body: {
          type: "object",
          properties: {
            clientId: { type: "string" },
            assessmentDate: { type: "string" },
            regions: { type: "array" },
            riskFactors: { type: "object" },
            createdBy: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };
        const body = request.body as any;

        const newAssessment: NewSkinAssessment = {
          clientId: body.clientId,
          tenantId,
          patientId,
          assessmentDate: body.assessmentDate || new Date().toISOString().split("T")[0],
          regions: body.regions || null,
          riskFactors: body.riskFactors || null,
          createdBy: body.createdBy,
        };

        const [created] = await db.insert(skinAssessments).values(newAssessment).returning();

        return reply.code(201).send({
          data: created,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "CREATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to create skin assessment",
          },
        });
      }
    }
  );

  // GET /patients/:patientId/skin-assessment-history
  fastify.get(
    `${basePath}-history`,
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get skin assessment history with photos",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: {
            patientId: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };

        const assessments = await db
          .select()
          .from(skinAssessments)
          .where(
            and(eq(skinAssessments.tenantId, tenantId), eq(skinAssessments.patientId, patientId))
          )
          .orderBy(desc(skinAssessments.assessmentDate));

        const photos = await db
          .select()
          .from(skinPhotos)
          .where(and(eq(skinPhotos.tenantId, tenantId), eq(skinPhotos.patientId, patientId)))
          .orderBy(desc(skinPhotos.takenAt));

        return reply.code(200).send({
          data: {
            assessments,
            photos,
          },
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "HISTORY_ERROR",
            message:
              error instanceof Error ? error.message : "Failed to get skin assessment history",
          },
        });
      }
    }
  );

  // POST /patients/:patientId/skin-photos
  fastify.post(
    `${basePath}/photos`,
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Upload skin photo with DSGVO consent gate",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: {
            patientId: { type: "string" },
          },
        },
        body: {
          type: "object",
          properties: {
            photoUrl: { type: "string" },
            skinAssessmentId: { type: "string" },
            takenAt: { type: "string" },
            consentConfirmed: { type: "boolean" },
            consentType: { type: "string" },
            takenBy: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };
        const body = request.body as any;

        // DSGVO-Gate: consentConfirmed must be true
        if (!body.consentConfirmed) {
          return reply.code(403).send({
            error: {
              code: "CONSENT_REQUIRED",
              message: "DSGVO consent confirmation is required for skin photos",
            },
          });
        }

        const newPhoto: NewSkinPhoto = {
          clientId: body.clientId || patientId,
          tenantId,
          patientId,
          photoUrl: body.photoUrl,
          skinAssessmentId: body.skinAssessmentId || null,
          takenAt: body.takenAt ? new Date(body.takenAt) : new Date(),
          consentConfirmed: true,
          consentType: body.consentType,
          takenBy: body.takenBy,
        };

        const [created] = await db.insert(skinPhotos).values(newPhoto).returning();

        return reply.code(201).send({
          data: created,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "UPLOAD_ERROR",
            message: error instanceof Error ? error.message : "Failed to upload skin photo",
          },
        });
      }
    }
  );

  // GET /patients/:patientId/caregiver-education
  fastify.get(
    `${basePath}/caregiver-education`,
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List caregiver education records for a patient",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: {
            patientId: { type: "string" },
          },
        },
        querystring: {
          type: "object",
          properties: {
            page: { type: "string", default: "1" },
            limit: { type: "string", default: "20" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };
        const query = request.query as any;
        const page = Number.parseInt(query.page || "1", 10);
        const limit = Math.min(Number.parseInt(query.limit || "20", 10), 100);
        const offset = (page - 1) * limit;

        const totalCount = await db
          .select({ count: caregiverEducation.id })
          .from(caregiverEducation)
          .where(
            and(
              eq(caregiverEducation.tenantId, tenantId),
              eq(caregiverEducation.patientId, patientId)
            )
          );

        const educations = await db
          .select()
          .from(caregiverEducation)
          .where(
            and(
              eq(caregiverEducation.tenantId, tenantId),
              eq(caregiverEducation.patientId, patientId)
            )
          )
          .orderBy(desc(caregiverEducation.educationDate))
          .limit(limit)
          .offset(offset);

        return reply.code(200).send({
          data: educations,
          meta: {
            page,
            limit,
            total: totalCount.length,
          },
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "LIST_ERROR",
            message:
              error instanceof Error ? error.message : "Failed to list caregiver education records",
          },
        });
      }
    }
  );

  // POST /patients/:patientId/caregiver-education
  fastify.post(
    `${basePath}/caregiver-education`,
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Record caregiver education session",
        tags: ["Stammdaten"],
        params: {
          type: "object",
          properties: {
            patientId: { type: "string" },
          },
        },
        body: {
          type: "object",
          required: ["educationDate", "topic", "attendee", "comprehensionConfirmed"],
          properties: {
            educationDate: { type: "string" },
            topic: { type: "string" },
            attendee: { type: "string" },
            comprehensionConfirmed: { type: "boolean" },
            educatedBy: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };
        const body = request.body as any;

        const educationDate = body.educationDate || new Date().toISOString().split("T")[0];
        if (educationDate > new Date().toISOString().split("T")[0]) {
          return reply.code(400).send({
            error: {
              code: "INVALID_DATE",
              message: "education_date must not be in the future",
            },
          });
        }

        const newEducation: NewCaregiverEducation = {
          clientId: body.clientId || patientId,
          tenantId,
          patientId,
          educationDate,
          topic: body.topic,
          attendee: body.attendee,
          comprehensionConfirmed: body.comprehensionConfirmed,
          educatedBy: body.educatedBy || null,
        };

        const [created] = await db.insert(caregiverEducation).values(newEducation).returning();

        return reply.code(201).send({
          data: created,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "CREATE_ERROR",
            message:
              error instanceof Error ? error.message : "Failed to record caregiver education",
          },
        });
      }
    }
  );
}
