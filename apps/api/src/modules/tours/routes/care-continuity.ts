import type { FastifyRequest, FastifyReply } from "fastify";
import { db } from "@aivio/db";
import { careContinuity } from "@aivio/db";
import { eq, and } from "drizzle-orm";
import { EventsService } from "../../events/service.js";

export async function registerCareContinuityRoutes(fastify: any) {
  const basePath = "/api/v1/tour-assignments/:id/care-continuity";

  fastify.patch(
    basePath,
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update care continuity for a tour assignment",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
          },
        },
        body: {
          type: "object",
          properties: {
            primaryCaregiverId: { type: "string" },
            activeSince: { type: "string", format: "date" },
            changeAlertEnabled: { type: "boolean" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { id } = request.params as { id: string };
        const body = request.body as any;

        const existing = await db.query.careContinuity.findFirst({
          where: and(eq(careContinuity.clientId, id), eq(careContinuity.tenantId, tenantId)),
        });

        let updated: typeof careContinuity.$inferSelect | undefined;
        if (existing) {
          [updated] = await db
            .update(careContinuity)
            .set({
              primaryCaregiverId: body.primaryCaregiverId ?? existing.primaryCaregiverId,
              activeSince: body.activeSince ?? existing.activeSince,
              changeAlertEnabled: body.changeAlertEnabled ?? existing.changeAlertEnabled,
              updatedAt: new Date(),
            })
            .where(eq(careContinuity.id, existing.id))
            .returning();
        } else {
          if (!body.primaryCaregiverId) {
            return reply.code(400).send({
              error: {
                code: "VALIDATION_ERROR",
                message: "primaryCaregiverId is required for new care continuity",
              },
            });
          }

          const [created] = await db
            .insert(careContinuity)
            .values({
              tenantId,
              clientId: id,
              primaryCaregiverId: body.primaryCaregiverId,
              activeSince: body.activeSince,
              changeAlertEnabled: body.changeAlertEnabled ?? true,
            })
            .returning();
          updated = created;
        }

        if (body.activeSince) {
          const eventsService = new EventsService();
          await eventsService.track({
            eventType: "STAMMDATEN_CARE_CONTINUITY_ACTIVATED",
            userId: (request.user as any).userId,
            tenantId,
            properties: {
              clientId: id,
              careContinuityId: updated.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        return reply.code(200).send({
          data: updated,
        });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: "UPDATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to update care continuity",
          },
        });
      }
    }
  );
}
