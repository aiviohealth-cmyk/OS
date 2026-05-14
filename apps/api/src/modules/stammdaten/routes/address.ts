import type { FastifyRequest, FastifyReply } from "fastify";

interface PhotonFeature {
  geometry?: {
    coordinates?: [number, number];
  };
  properties?: {
    name?: string;
    street?: string;
    housenumber?: string;
    postcode?: string;
    city?: string;
    locality?: string;
    streetdirection?: string;
    country?: string;
    countrycode?: string;
    osm_key?: string;
    osm_value?: string;
    extent?: [number, number, number, number];
  };
}

export async function registerAddressRoutes(fastify: any) {
  // GET /api/v1/address/autocomplete - Address autocomplete via Photon (Komoot)
  fastify.get(
    "/api/v1/address/autocomplete",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Address autocomplete using Photon (Komoot)",
        tags: ["Stammdaten"],
        querystring: {
          type: "object",
          properties: {
            q: { type: "string" },
            limit: { type: "number", minimum: 1, maximum: 20, default: 5 },
          },
          required: ["q"],
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { q, limit = 5 } = request.query as {
          q: string;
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
        const rateLimitKey = `address-autocomplete:${q}`;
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

        // Photon API URL with DE bounding box for better German address results
        // bbox format: minLon,minLat,maxLon,maxLat (Germany: 5.9,47.3,15.0,55.1)
        const photonUrl = new URL("https://photon.komoot.io/api/");
        photonUrl.searchParams.append("q", q);
        photonUrl.searchParams.append("lang", "de");
        photonUrl.searchParams.append("limit", limit.toString());
        photonUrl.searchParams.append("bbox", "5.9,47.3,15.0,55.1"); // Germany bounding box

        const response = await fetch(photonUrl.toString(), {
          headers: {
            "User-Agent": "aivio-health/1.0 (support@aivio.health)",
          },
        });

        if (!response.ok) {
          if (response.status === 429) {
            return reply.code(503).send({
              error: {
                code: "EXTERNAL_RATE_LIMITED",
                message: "Photon rate limit exceeded. Please try again later.",
              },
            });
          }
          throw new Error(`Photon error: ${response.status} ${response.statusText}`);
        }

        const photonData = await response.json();
        const features: PhotonFeature[] = photonData.features || [];

        // Transform and filter results from GeoJSON format
        const results = features
          .filter((feature) => {
            const props = feature.properties;
            return props && (props.postcode || props.city || props.locality);
          })
          .map((feature) => {
            const props = feature.properties || {};
            const coords = feature.geometry?.coordinates || [0, 0];

            // Build display name from components
            const parts = [
              props.street,
              props.housenumber,
              props.postcode,
              props.city || props.locality,
            ].filter(Boolean);

            return {
              displayName: parts.join(", "),
              street: props.street || "",
              houseNumber: props.housenumber || "",
              postalCode: props.postcode || "",
              city: props.city || props.locality || "",
              lat: coords[1] || 0,
              lon: coords[0] || 0,
            };
          });

        return reply.code(200).send({
          results,
        });
      } catch (error) {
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
