import type { FastifyRequest, FastifyReply } from "fastify";
import { db } from "../../../db/db";
import { gkvDirectory } from "../../../db/schema/gkvDirectory";
import { eq, ilike, and } from "drizzle-orm";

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
        const { q, limit = 10 } = request.query as { q: string; limit?: number };
        const searchQuery = `%${q}%`;

        // Search on name and ik_nummer, only active entries
        const results = await db
          .select()
          .from(gkvDirectory)
          .where(
            and(
              eq(gkvDirectory.active, true),
              ilike(gkvDirectory.name, searchQuery) || ilike(gkvDirectory.ikNummer, searchQuery)
            )
          )
          .limit(limit);

        return reply.code(200).send({
          results,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "SEARCH_ERROR",
            message: error instanceof Error ? error.message : "Failed to search GKV directory",
          },
        });
      }
    }
  );
}