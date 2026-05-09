import type { FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { searchPlaces, getPlaceDetails } from "../services/places.service.js";

const AutocompleteQuerySchema = z.object({
  q: z.string().min(2).max(200),
});

const DetailsQuerySchema = z.object({
  placeId: z.string().min(1).max(300),
});

export async function registerPlacesRoutes(fastify: any) {
  // Tighter rate limit for Places proxy: 60 req/min per IP
  await fastify.register(async (instance: any) => {
    instance.addHook(
      "onRequest",
      async (_req: FastifyRequest, reply: FastifyReply) => {
        // onboarding routes are public — no JWT check
        void reply;
      },
    );

    instance.get(
      "/api/onboarding/places/autocomplete",
      {
        config: { rateLimit: { max: 60, timeWindow: "1 minute" } },
        schema: {
          description: "Google Places autocomplete proxy for company search",
          tags: ["Onboarding"],
          querystring: {
            type: "object",
            required: ["q"],
            properties: { q: { type: "string", minLength: 2 } },
          },
        },
      },
      async (request: FastifyRequest, reply: FastifyReply) => {
        try {
          const { q } = AutocompleteQuerySchema.parse(request.query);
          const results = await searchPlaces(q);
          return reply.code(200).send({ data: results });
        } catch (error) {
          if (error instanceof z.ZodError) {
            return reply.code(400).send({
              error: {
                code: "VALIDATION_ERROR",
                message: error.errors[0]?.message,
              },
            });
          }
          return reply.code(502).send({
            error: {
              code: "PLACES_API_ERROR",
              message:
                error instanceof Error ? error.message : "Places lookup failed",
            },
          });
        }
      },
    );

    instance.get(
      "/api/onboarding/places/details",
      {
        config: { rateLimit: { max: 60, timeWindow: "1 minute" } },
        schema: {
          description:
            "Google Places details proxy — returns name, address, phone",
          tags: ["Onboarding"],
          querystring: {
            type: "object",
            required: ["placeId"],
            properties: { placeId: { type: "string" } },
          },
        },
      },
      async (request: FastifyRequest, reply: FastifyReply) => {
        try {
          const { placeId } = DetailsQuerySchema.parse(request.query);
          const details = await getPlaceDetails(placeId);
          return reply.code(200).send({ data: details });
        } catch (error) {
          if (error instanceof z.ZodError) {
            return reply.code(400).send({
              error: {
                code: "VALIDATION_ERROR",
                message: error.errors[0]?.message,
              },
            });
          }
          return reply.code(502).send({
            error: {
              code: "PLACES_API_ERROR",
              message:
                error instanceof Error
                  ? error.message
                  : "Places details failed",
            },
          });
        }
      },
    );
  });
}
