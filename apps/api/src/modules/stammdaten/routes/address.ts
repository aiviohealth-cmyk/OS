import type { FastifyRequest, FastifyReply } from "fastify";
import { ZodError } from "zod";

interface NominatimResult {
  display_name: string;
  address: {
    road?: string;
    house_number?: string;
    postcode?: string;
    city?: string;
    town?: string;
    village?: string;
  };
  lat: string;
  lon: string;
}

export async function registerAddressRoutes(fastify: any) {
  // GET /api/v1/address/autocomplete - Address autocomplete via Nominatim
  fastify.get(
    "/api/v1/address/autocomplete",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Address autocomplete using Nominatim",
        tags: ["Stammdaten"],
        querystring: {
          type: "object",
          properties: {
            q: { type: "string" },
            countrycodes: { type: "string", default: "de" },
            limit: { type: "number", minimum: 1, maximum: 20, default: 5 },
          },
          required: ["q"],
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { q, countrycodes = "de", limit = 5 } = request.query as {
          q: string;
          countrycodes?: string;
          limit?: number;
        };

        // Validate input
        if (!q || q.trim().length === 0) {
          return reply.code(400).send({
            error: {
              code: "VALIDATION_ERROR",
              message: "Search query 'q' is required",
            },
          });
        }

        // Rate limiting: 1 req/s
        const rateLimitKey = `address-autocomplete:${q}:${countrycodes}`;
        const rateLimitTtl = 1000; // 1 second

        // Simple in-memory rate limiting (in production use Redis)
        const lastCall = (fastify as any).rateLimitStore?.get(rateLimitKey);
        const now = Date.now();
        if (lastCall && now - lastCall < rateLimitTtl) {
          return reply.code(429).send({
            error: {
              code: "RATE_LIMITED",
              message: "Rate limit exceeded. Max 1 request per second.",
            },
          });
        }
        (fastify as any).rateLimitStore = (fastify as any).rateLimitStore || new Map();
        (fastify as any).rateLimitStore.set(rateLimitKey, now);

        // Proxy to Nominatim
        const nominatimUrl = new URL("https://nominatim.openstreetmap.org/search");
        nominatimUrl.searchParams.append("q", q);
        nominatimUrl.searchParams.append("format", "jsonv2");
        nominatimUrl.searchParams.append("countrycodes", countrycodes);
        nominatimUrl.searchParams.append("addressdetails", "1");
        nominatimUrl.searchParams.append("limit", limit.toString());

        const response = await fetch(nominatimUrl.toString(), {
          headers: {
            "User-Agent": "aivio-health/1.0 (support@aivio.health)",
          },
        });

        if (!response.ok) {
          if (response.status === 429) {
            return reply.code(503).send({
              error: {
                code: "EXTERNAL_RATE_LIMITED",
                message: "Nominatim rate limit exceeded. Please try again later.",
              },
            });
          }
          throw new Error(`Nominatim error: ${response.status} ${response.statusText}`);
        }

        const data: NominatimResult[] = await response.json();

        // Transform and filter results
        const results = data
          .filter((item) => item.address.postcode) // Only addresses with postal code
          .map((item) => ({
            displayName: item.display_name,
            street: item.address.road || "",
            houseNumber: item.address.house_number || "",
            postalCode: item.address.postcode || "",
            city: item.address.city || item.address.town || item.address.village || "",
            lat: parseFloat(item.lat),
            lon: parseFloat(item.lon),
          }));

        return reply.code(200).send({
          results,
        });
      } catch (error) {
        if (error instanceof ZodError) {
          return reply.code(400).send({
            error: {
              code: "VALIDATION_ERROR",
              message: error.message,
            },
          });
        }
        return reply.code(500).send({
          error: {
            code: "INTERNAL_ERROR",
            message: error instanceof Error ? error.message : "Internal server error",
          },
        });
      }
    }
  );
}