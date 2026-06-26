import { db, doctorsDirectory } from "@orai/db";
import { and, eq, ilike, or, sql } from "@orai/db";
import type { FastifyReply, FastifyRequest } from "fastify";

export async function registerDoctorsDirectoryRoutes(fastify: any) {
  fastify.get(
    "/api/v1/doctors/directory/search",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "Search doctors directory (GIN Full-Text-Search über KBV-Daten, ~500k Einträge)",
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

function buildTsQuery(q: string): string {
  const sanitized = q
    .trim()
    .replace(/['"\\;]/g, "");
  
  return sanitized
    .split(/\s+/)
    .filter(Boolean)
    .map((term) => `${term}:*`)
    .join(" & ");
}

async function searchDoctorsDirectoryFts({
  q,
  plz,
  fachgebiet,
  limit,
}: {
  q: string;
  plz?: string;
  fachgebiet?: string;
  limit: number;
}): Promise<any[]> {
  const tsQuery = buildTsQuery(q);
  if (!tsQuery) return [];

  const plzFilter = plz ? sql`AND postal_code = ${plz}` : sql``;
  const fachFilter = fachgebiet ? sql`AND fachgebiet ILIKE ${`%${fachgebiet}%`}` : sql``;

  let rows = await db.execute(sql`
    SELECT
      lanr, bsnr, nachname, vorname, fachgebiet,
      praxis_name AS "praxisName", street,
      postal_code AS "postalCode", city, phone,
      ts_rank(search_vector, to_tsquery('german', ${tsQuery})) AS rank
    FROM doctors_directory
    WHERE search_vector @@ to_tsquery('german', ${tsQuery})
      ${plzFilter}
      ${fachFilter}
    ORDER BY rank DESC, nachname ASC
    LIMIT ${limit}
  `);

  if ((rows as any[]).length === 0) {
    rows = await db.execute(sql`
      SELECT DISTINCT ON (lanr)
        lanr, bsnr, nachname, vorname, fachgebiet,
        praxis_name AS "praxisName", street,
        postal_code AS "postalCode", city, phone,
        0 AS rank
      FROM doctors_directory
      WHERE (nachname ILIKE ${`%${q}%`} OR vorname ILIKE ${`%${q}%`} OR city ILIKE ${`%${q}%`} OR praxis_name ILIKE ${`%${q}%`})
        ${plzFilter}
        ${fachFilter}
      LIMIT ${limit}
    `);
  }

  return (rows as any[]).map((r) => ({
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
  // Use GIN full-text search when a text query is provided
  if (q && q.trim().length > 0) {
    try {
      const ftsResults = await searchDoctorsDirectoryFts({ q, plz, fachgebiet, limit });
      if (ftsResults.length > 0) return ftsResults;
    } catch {
      // GIN index not yet available (pre-migration) — fall through to ILIKE
    }
  }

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
