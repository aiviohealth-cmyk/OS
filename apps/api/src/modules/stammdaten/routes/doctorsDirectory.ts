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
          "Search doctors directory (GIN FTS + LANR/BSNR/Fachrichtung exact/hybrid search)",
        tags: ["Stammdaten", "Ärzte"],
        querystring: {
          type: "object",
          properties: {
            q: { type: "string", description: "Free-text search (name, city, PLZ, Fachrichtung)" },
            plz: { type: "string", description: "Postal code filter" },
            fachgebiet: { type: "string", description: "Specialty filter (substring)" },
            lanr: { type: "string", description: "LANR exact match" },
            bsnr: { type: "string", description: "BSNR exact match" },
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
          lanr,
          bsnr,
          limit = 20,
        } = request.query as {
          q?: string;
          plz?: string;
          fachgebiet?: string;
          lanr?: string;
          bsnr?: string;
          limit?: number;
        };

        const results = await searchDoctorsDirectory({
          q,
          plz,
          fachgebiet,
          lanr,
          bsnr,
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

const MEDICAL_TITLE_PREFIXES = /^(Dr\.|Prof\.\s+Dr\.|Prof\.|Dipl\.-Med\.|PD\s+Dr\.)\s+/i;

function stripMedicalTitle(q: string): { query: string; title: string | null } {
  const match = q.match(MEDICAL_TITLE_PREFIXES);
  if (match) {
    return { query: q.slice(match[0].length).trim(), title: match[1].trim() };
  }
  return { query: q, title: null };
}

function buildTsQuery(q: string): string {
  const sanitized = q.trim().replace(/['"\\;]/g, "");

  return sanitized
    .split(/\s+/)
    .filter(Boolean)
    .map((term) => `${term}:*`)
    .join(" & ");
}

function buildIlikeFallbackConditions(q: string, columnRefs: Record<string, any>) {
  const tokens = q.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;
  if (tokens.length === 1) {
    const term = `%${tokens[0]}%`;
    return sql`(${columnRefs.nachname} ILIKE ${term} OR ${columnRefs.vorname} ILIKE ${term} OR ${columnRefs.city} ILIKE ${term} OR ${columnRefs.praxis_name} ILIKE ${term})`;
  }
  const tokenConditions = tokens.map((token) => {
    const term = `%${token}%`;
    return sql`(${columnRefs.nachname} ILIKE ${term} OR ${columnRefs.vorname} ILIKE ${term} OR ${columnRefs.city} ILIKE ${term} OR ${columnRefs.praxis_name} ILIKE ${term})`;
  });
  return sql`${sql.join(tokenConditions, sql` AND `)}`;
}

async function searchDoctorsDirectoryFts({
  q,
  plz,
  fachgebiet,
  lanr,
  bsnr,
  limit,
}: {
  q: string;
  plz?: string;
  fachgebiet?: string;
  lanr?: string;
  bsnr?: string;
  limit: number;
}): Promise<any[]> {
  const { query: searchQuery, title } = stripMedicalTitle(q);
  const tsQuery = buildTsQuery(searchQuery);
  if (!tsQuery) return [];

  const plzFilter = plz ? sql`AND postal_code = ${plz}` : sql``;
  const fachFilter = fachgebiet ? sql`AND fachgebiet ILIKE ${`%${fachgebiet}%`}` : sql``;
  const titelFilter = title ? sql`AND titel ILIKE ${`%${title}%`}` : sql``;
  const lanrFilter = lanr ? sql`AND lanr = ${lanr}` : sql``;
  const bsnrFilter = bsnr ? sql`AND bsnr = ${bsnr}` : sql``;

  const fachrichtungFilter = sql`AND (fachgebiet ILIKE ${`%${searchQuery}%`})`;

  let rows = await db.execute(sql`
    SELECT
      lanr, bsnr, titel, nachname, vorname, fachgebiet,
      praxis_name AS "praxisName", street,
      postal_code AS "postalCode", city, phone,
      ts_rank(search_vector, to_tsquery('german', ${tsQuery})) AS rank
    FROM doctors_directory
    WHERE (
      search_vector @@ to_tsquery('german', ${tsQuery})
      ${fachrichtungFilter}
    )
      ${titelFilter}
      ${plzFilter}
      ${fachFilter}
      ${lanrFilter}
      ${bsnrFilter}
    ORDER BY rank DESC, nachname ASC
    LIMIT ${limit}
  `);

  if ((rows as any[]).length === 0) {
    const columnRefs = {
      nachname: sql`nachname`,
      vorname: sql`vorname`,
      city: sql`city`,
      praxis_name: sql`praxis_name`,
    };
    const ilikeConditions = buildIlikeFallbackConditions(searchQuery, columnRefs);
    const ilikeTitelFilter = title ? sql`AND titel ILIKE ${`%${title}%`}` : sql``;

    rows = await db.execute(sql`
      SELECT DISTINCT ON (lanr)
        lanr, bsnr, titel, nachname, vorname, fachgebiet,
        praxis_name AS "praxisName", street,
        postal_code AS "postalCode", city, phone,
        0 AS rank
      FROM doctors_directory
      WHERE (
        ${ilikeConditions}
        ${fachrichtungFilter}
      )
        ${ilikeTitelFilter}
        ${plzFilter}
        ${fachFilter}
        ${lanrFilter}
        ${bsnrFilter}
      LIMIT ${limit}
    `);
  }

  return (rows as any[]).map((r) => ({
    lanr: r.lanr,
    bsnr: r.bsnr,
    titel: r.titel,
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
  lanr,
  bsnr,
  limit,
}: {
  q?: string;
  plz?: string;
  fachgebiet?: string;
  lanr?: string;
  bsnr?: string;
  limit: number;
}): Promise<any[]> {
  if (q && q.trim().length > 0) {
    try {
      const ftsResults = await searchDoctorsDirectoryFts({ q, plz, fachgebiet, lanr, bsnr, limit });
      if (ftsResults.length > 0) return ftsResults;
    } catch {}
  }

  const conditions: any[] = [];

  if (plz) {
    conditions.push(eq(doctorsDirectory.postalCode, plz));
  }

  if (fachgebiet) {
    conditions.push(ilike(doctorsDirectory.fachgebiet, `%${fachgebiet}%`));
  }

  if (lanr) {
    conditions.push(eq(doctorsDirectory.lanr, lanr));
  }

  if (bsnr) {
    conditions.push(eq(doctorsDirectory.bsnr, bsnr));
  }

  if (q) {
    const { query: searchQuery } = stripMedicalTitle(q);
    const tokens = searchQuery.trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 1) {
      const term = `%${tokens[0]}%`;
      conditions.push(
        or(
          ilike(doctorsDirectory.nachname, term),
          ilike(doctorsDirectory.vorname, term),
          ilike(doctorsDirectory.city, term),
          ilike(doctorsDirectory.fachgebiet, term),
          eq(doctorsDirectory.postalCode, tokens[0]),
          eq(doctorsDirectory.lanr, tokens[0]),
          eq(doctorsDirectory.bsnr, tokens[0])
        )
      );
    } else {
      const tokenConditions = tokens.map((token) => {
        const term = `%${token}%`;
        return or(
          ilike(doctorsDirectory.nachname, term),
          ilike(doctorsDirectory.vorname, term),
          ilike(doctorsDirectory.city, term),
          ilike(doctorsDirectory.praxisName, term),
          ilike(doctorsDirectory.fachgebiet, term)
        );
      });
      conditions.push(and(...tokenConditions));
    }
  }

  const baseQuery = db.select().from(doctorsDirectory);

  const results = await (conditions.length > 0
    ? baseQuery.where(and(...conditions))
    : baseQuery
  ).limit(limit);

  return results.map((r) => ({
    lanr: r.lanr,
    bsnr: r.bsnr,
    titel: r.titel,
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
