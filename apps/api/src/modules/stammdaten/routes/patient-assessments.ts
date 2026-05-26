import type { FastifyRequest, FastifyReply } from "fastify";
import { PatientAssessmentsService } from "../services/patient-assessments.js";
import {
  PatientAssessmentCreateSchema,
  PatientAssessmentListQuerySchema,
} from "../../../schemas/stammdaten.js";

export async function registerPatientAssessmentsRoutes(fastify: any) {
  const basePath = "/api/v1/stammdaten/patients/:patientId/assessments";

  fastify.get(
    basePath,
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List patient assessments with due status",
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

        const service = new PatientAssessmentsService(tenantId);
        const assessments = await service.listWithDueStatus(patientId);

        return reply.code(200).send({
          data: assessments,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "LIST_ERROR",
            message: error instanceof Error ? error.message : "Failed to list assessments",
          },
        });
      }
    }
  );

  fastify.get(
    `${basePath}/history`,
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List patient assessments history by type",
        tags: ["Stammdaten"],
        querystring: {
          type: "object",
          properties: {
            type: {
              type: "string",
              enum: ["barthel", "nrs", "braden", "sturzrisiko", "bmi", "mini_cog"],
            },
          },
        },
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
        const query = PatientAssessmentListQuerySchema.parse(request.query);

        const service = new PatientAssessmentsService(tenantId);
        const assessments = await service.listByPatientId(patientId, query.type);

        return reply.code(200).send({
          data: assessments,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "LIST_ERROR",
            message: error instanceof Error ? error.message : "Failed to list assessments",
          },
        });
      }
    }
  );

  fastify.post(
    basePath,
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create a new patient assessment",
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
            assessmentType: { type: "string" },
            assessmentDatum: { type: "string" },
            scoresDetail: { type: "object" },
            bewertetVon: { type: "string" },
            notizen: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { patientId } = request.params as { patientId: string };
        const data = PatientAssessmentCreateSchema.parse(request.body);

        const assessmentType = data.assessmentType as "barthel" | "nrs" | "braden";
        let scoreTotal: number;

        if (assessmentType === "barthel") {
          const scores = data.scoresDetail as {
            essen: number;
            bad: number;
            koerperpflege: number;
            ankleiden: number;
            stuhlkontrolle: number;
            harnkontrolle: number;
            toilette: number;
            transfer: number;
            mobilitaet: number;
            treppensteigen: number;
          };
          scoreTotal =
            scores.essen +
            scores.bad +
            scores.koerperpflege +
            scores.ankleiden +
            scores.stuhlkontrolle +
            scores.harnkontrolle +
            scores.toilette +
            scores.transfer +
            scores.mobilitaet +
            scores.treppensteigen;
        } else if (assessmentType === "nrs") {
          const scores = data.scoresDetail as { score: number };
          scoreTotal = scores.score;
        } else {
          const scores = data.scoresDetail as {
            sensorik: number;
            feuchtigkeit: number;
            aktivitaet: number;
            mobilitaet: number;
            ernaehrung: number;
            reibung: number;
          };
          scoreTotal =
            scores.sensorik +
            scores.feuchtigkeit +
            scores.aktivitaet +
            scores.mobilitaet +
            scores.ernaehrung +
            scores.reibung;
        }

        const service = new PatientAssessmentsService(tenantId);
        const assessment = await service.create({
          patientId,
          assessmentType: data.assessmentType,
          assessmentDatum: data.assessmentDatum || new Date().toISOString().split("T")[0],
          scoreTotal: scoreTotal.toString(),
          scoresDetail: data.scoresDetail as Record<string, unknown>,
          bewertetVon: data.bewertetVon,
          notizen: data.notizen,
        });

        return reply.code(201).send({
          data: assessment,
        });
      } catch (error) {
        if (error instanceof Error && error.message.includes("validation")) {
          return reply.code(422).send({
            error: {
              code: "VALIDATION_ERROR",
              message: error.message,
            },
          });
        }
        return reply.code(400).send({
          error: {
            code: "CREATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to create assessment",
          },
        });
      }
    }
  );
}
