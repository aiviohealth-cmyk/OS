import { db, doctorsDirectory } from "@aivio/db";
import { and, eq, ilike, or } from "@aivio/db";
import type { FastifyReply, FastifyRequest } from "fastify";

export async function registerDoctorsDirectoryRoutes(fastify: any) {
  fastify.get(
    "/api/v1/doctors/directory/search",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Search doctors directory (Full-Text-Search über KBV-Daten)",
        tags: ["Stammdaten", "Ärzte"],
        querystring: {
          type: "object",
          properties: {
            q: { type: "string", description: "Search query (name, city, PLZ)" },
            plz: { type: "string", description: "Postal code filter" },
            fachgebiet: { type: "string", description: "Specialty filter" },
            limit: { type: "number", minimum: 1, maximum: 50, default: 20 },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const {
          q,
          plz,
          fachgebiet,
          limit = 20,
        } = request.query as {
          q?: string;
          plz?: string;
          fachgebiet?: string;
          limit?: number;
        };

        const results = await searchDoctorsDirectory({
          q,
          plz,
          fachgebiet,
          limit,
        });

        return reply.code(200).send({ results });
      } catch (error) {
        return reply.code(500).send({
          error: {
            code: "SEARCH_ERROR",
            message: error instanceof Error ? error.message : "Failed to search doctors directory",
          },
        });
      }
    }
  );
}

async function searchDoctorsDirectory({
  q,
  plz,
  fachgebiet,
  limit,
}: {
  q?: string;
  plz?: string;
  fachgebiet?: string;
  limit: number;
}): Promise<any[]> {
  const conditions: any[] = [];

  if (plz) {
    conditions.push(eq(doctorsDirectory.postalCode, plz));
  }

  if (fachgebiet) {
    conditions.push(ilike(doctorsDirectory.fachgebiet, `%${fachgebiet}%`));
  }

  if (q) {
    conditions.push(
      or(
        ilike(doctorsDirectory.nachname, `%${q}%`),
        ilike(doctorsDirectory.vorname, `%${q}%`),
        ilike(doctorsDirectory.city, `%${q}%`),
        eq(doctorsDirectory.postalCode, q)
      )
    );
  }

  const baseQuery = db.select().from(doctorsDirectory);

  const results = await (conditions.length > 0
    ? baseQuery.where(and(...conditions))
    : baseQuery
  ).limit(limit);

  return results.map((r) => ({
    lanr: r.lanr,
    bsnr: r.bsnr,
    nachname: r.nachname,
    vorname: r.vorname,
    fachgebiet: r.fachgebiet,
    praxisName: r.praxisName,
    street: r.street,
    postalCode: r.postalCode,
    city: r.city,
    phone: r.phone,
  }));
}
