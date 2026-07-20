import { db, gkvDirectory, gkvSyncLog } from "@orai/db";
import { and, desc, eq, ilike, or } from "@orai/db";
import type { FastifyReply, FastifyRequest } from "fastify";
import { syncGkvDirectory } from "../../../lib/gkv-sync-cron.js";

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

  // GET /api/v1/gkv-directory/sync-log - Get sync history
  fastify.get(
    "/api/v1/gkv-directory/sync-log",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get GKV sync history",
        tags: ["Stammdaten"],
        querystring: {
          type: "object",
          properties: {
            limit: { type: "number", minimum: 1, maximum: 100, default: 10 },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { limit = 10 } = request.query as { limit?: number };

        const results = await db
          .select()
          .from(gkvSyncLog)
          .orderBy(desc(gkvSyncLog.syncTimestamp))
          .limit(limit);

        return reply.code(200).send({ results });
      } catch (error) {
        return reply.code(500).send({
          error: {
            code: "SYNC_LOG_ERROR",
            message: error instanceof Error ? error.message : "Failed to get sync log",
          },
        });
      }
    }
  );

  // POST /api/v1/gkv-directory/sync - Manually trigger sync (admin only)
  fastify.post(
    "/api/v1/gkv-directory/sync",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Manually trigger GKV sync",
        tags: ["Stammdaten"],
        body: {
          type: "object",
          properties: {
            force: { type: "boolean", default: false },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user;
        if (!user || user.role !== "admin") {
          return reply.code(403).send({
            error: {
              code: "FORBIDDEN",
              message: "Only admins can trigger manual sync",
            },
          });
        }

        const result = await syncGkvDirectory();

        return reply.code(200).send({
          message: "GKV sync completed",
          ...result,
        });
      } catch (error) {
        return reply.code(500).send({
          error: {
            code: "SYNC_ERROR",
            message: error instanceof Error ? error.message : "Failed to sync GKV directory",
          },
        });
      }
    }
  );
}
