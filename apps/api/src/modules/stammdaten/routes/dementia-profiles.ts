import type { FastifyInstance } from "fastify";

export default async function dementiaProfilesRoutes(fastify: FastifyInstance) {
  const { db } = fastify;

  // GET /api/v1/clients/:id/dementia-profile
  fastify.get(
    "/api/v1/clients/:id/dementia-profile",
    {
      schema: {
        params: {
          type: "object",
          properties: { id: { type: "string" } },
          required: ["id"],
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const profile = await db.query.dementiaProfiles.findFirst({
        where: (dp, { eq }) => eq(dp.clientId, id),
      });
      if (!profile) {
        return reply.code(404).send({ error: "Dementia profile not found" });
      }
      return reply.send(profile);
    }
  );

  // POST /api/v1/clients/:id/dementia-profile
  fastify.post(
    "/api/v1/clients/:id/dementia-profile",
    {
      schema: {
        params: {
          type: "object",
          properties: { id: { type: "string" } },
          required: ["id"],
        },
        body: {
          type: "object",
          properties: {
            clientId: { type: "string" },
            cognitiveScore: { type: ["string", "null"] },
            assessmentDate: { type: ["string", "null"] },
            assessedBy: { type: "string" },
            biographyData: { type: ["object", "null"] },
            interventions: { type: ["object", "null"] },
            nextAssessmentDate: { type: ["string", "null"] },
          },
          required: ["assessedBy"],
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = request.body as {
        clientId?: string;
        cognitiveScore?: string | null;
        assessmentDate?: string | null;
        assessedBy: string;
        biographyData?: Record<string, unknown> | null;
        interventions?: Record<string, unknown> | null;
        nextAssessmentDate?: string | null;
      };

      const data = {
        ...body,
        clientId: id,
      };

      const [profile] = await db
        .insert(fastify.db.schema.dementiaProfiles)
        .values(data)
        .returning();
      return reply.code(201).send(profile);
    }
  );
}
