import { db, doctors, doctorsDirectory } from "@aivio/db";
import { and, eq, ilike, or } from "@aivio/db";
import type { FastifyReply, FastifyRequest } from "fastify";

export async function registerDoctorsDirectoryRoutes(fastify: any) {
  // GET /api/v1/doctors/directory/search - Search doctors directory with KBV fallback
  fastify.get(
    "/api/v1/doctors/directory/search",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Search doctors directory (KBV Arztsuche + local fallback)",
        tags: ["Stammdaten", "Ärzte"],
        querystring: {
          type: "object",
          properties: {
            q: { type: "string", description: "Search query (name)" },
            plz: { type: "string", description: "Postal code filter" },
            fachgebiet: { type: "string", description: "Specialty filter" },
            limit: { type: "number", minimum: 1, maximum: 20, default: 10 },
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
          limit = 10,
        } = request.query as {
          q?: string;
          plz?: string;
          fachgebiet?: string;
          limit?: number;
        };

        let results: any[] = [];

        // Try KBV 116117 Arztsuche API first
        try {
          const kbvResults = await searchKBVArztsuche({
            q,
            plz,
            fachgebiet,
            limit,
          });
          if (kbvResults && kbvResults.length > 0) {
            results = kbvResults;
          }
        } catch (kbvError) {
          // KBV API failed, fall through to local search
          fastify.log.warn({ kbvError }, "KBV Arztsuche API failed, using local fallback");
        }

        // Fallback: Search tenant-specific doctors table if KBV returns nothing
        if (results.length === 0 && q) {
          const user = request.user;
          const localResults = await searchLocalDoctors({
            q,
            plz,
            fachgebiet,
            limit,
            tenantId: user.tenantId,
          });
          results = localResults;
        }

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

async function searchKBVArztsuche({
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
  // Build KBV 116117 Arztsuche URL
  // Pattern: https://arztsuche.116117.de/de/medizin/suche?searchterm={q}&plz={plz}
  const baseUrl = "https://arztsuche.116117.de/arztsuche2/WebAPI/arzt";
  const params = new URLSearchParams();

  if (q) params.set("name", q);
  if (plz) params.set("plz", plz);
  if (fachgebiet) params.set("fachgebiet", fachgebiet);
  params.set("limit", String(limit));

  const url = `${baseUrl}?${params.toString()}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000); // 5s timeout

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "Aivio-Platform/1.0",
      },
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`KBV API returned ${response.status}`);
    }

    const data = await response.json();

    // Normalize KBV response to our schema
    return normalizeKBVResponse(data);
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

function normalizeKBVResponse(data: any): any[] {
  if (!data || !data.ergebnisse || !Array.isArray(data.ergebnisse)) {
    return [];
  }

  return data.ergebnisse.slice(0, 10).map((item: any) => ({
    lanr: item.lanr || null,
    bsnr: item.bsnr || null,
    nachname: item.nachname || "",
    vorname: item.vorname || null,
    fachgebiet: item.fachgebiet || null,
    praxisName: item.praxisName || null,
    street: item.strasse || null,
    postalCode: item.plz || null,
    city: item.ort || null,
    phone: item.telefon || null,
  }));
}

async function searchLocalDoctors({
  q,
  plz,
  fachgebiet,
  limit,
  tenantId,
}: {
  q?: string;
  plz?: string;
  fachgebiet?: string;
  limit: number;
  tenantId: string;
}): Promise<any[]> {
  const conditions: any[] = [eq(doctors.tenantId, tenantId)];

  if (q) {
    const searchQuery = `%${q}%`;
    conditions.push(or(ilike(doctors.nachname, searchQuery), ilike(doctors.vorname, searchQuery)));
  }

  if (plz) {
    conditions.push(eq(doctors.plz, plz));
  }

  if (fachgebiet) {
    conditions.push(ilike(doctors.fachgebiet, `%${fachgebiet}%`));
  }

  let tenantResults: any[] = [];
  try {
    tenantResults = await db
      .select()
      .from(doctors)
      .where(and(...conditions))
      .limit(limit);
  } catch {
    // tenantId may not be a valid UUID — fall through to global directory
  }

  if (tenantResults.length > 0) {
    return tenantResults.map((r) => ({
      lanr: r.lanr,
      bsnr: r.bsnr,
      nachname: r.nachname,
      vorname: r.vorname,
      fachgebiet: r.fachgebiet,
      praxisName: null,
      street: r.strasse,
      postalCode: r.plz,
      city: r.ort,
      phone: r.telefon,
    }));
  }

  // Fallback: search global doctorsDirectory table (no tenantId filter)
  const globalConditions: any[] = [];

  if (q) {
    const searchQuery = `%${q}%`;
    globalConditions.push(
      or(
        ilike(doctorsDirectory.nachname, searchQuery),
        ilike(doctorsDirectory.vorname, searchQuery)
      )
    );
  }

  if (plz) {
    globalConditions.push(eq(doctorsDirectory.postalCode, plz));
  }

  if (fachgebiet) {
    globalConditions.push(ilike(doctorsDirectory.fachgebiet, `%${fachgebiet}%`));
  }

  const globalQuery = db.select().from(doctorsDirectory);
  const globalResults = await (globalConditions.length > 0
    ? globalQuery.where(and(...globalConditions))
    : globalQuery
  ).limit(limit);

  return globalResults.map((r) => ({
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
