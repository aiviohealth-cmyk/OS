import { db, gkvDirectory } from "@orai/db";
import { and, eq, ilike, or } from "@orai/db";
import type { FastifyReply, FastifyRequest } from "fastify";

export async function registerGkvDirectoryRoutes(fastify: any) {
  // GET /api/v1/gkv-directory/search - Search GKV directory
  fastify.get(
    "/api/v1/gkv-directory/search",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Search central GKV directory",
        tags: ["Stammdaten"],
        querystring: {
          type: "object",
          properties: {
            q: { type: "string" },
            limit: { type: "number", minimum: 1, maximum: 20, default: 10 },
          },
          required: ["q"],
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { q, limit = 10 } = request.query as {
          q: string;
          limit?: number;
        };
        const searchQuery = `%${q}%`;

        // Explicit column selection to avoid issues with migration mismatches
        const results = await db
          .select({
            id: gkvDirectory.id,
            name: gkvDirectory.name,
            shortName: gkvDirectory.shortName,
            ikNummer: gkvDirectory.ikNummer,
            type: gkvDirectory.type,
            active: gkvDirectory.active,
            createdAt: gkvDirectory.createdAt,
            updatedAt: gkvDirectory.updatedAt,
          })
          .from(gkvDirectory)
          .where(
            and(
              eq(gkvDirectory.active, true),
              or(ilike(gkvDirectory.name, searchQuery), ilike(gkvDirectory.ikNummer, searchQuery))
            )
          )
          .limit(limit);

        return reply.code(200).send({ results });
      } catch (error) {
        return reply.code(500).send({
          error: {
            code: "SEARCH_ERROR",
            message: error instanceof Error ? error.message : "Failed to search GKV directory",
          },
        });
      }
    }
  );
}
