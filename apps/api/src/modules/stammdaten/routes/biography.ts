import type { FastifyInstance } from "fastify";
import { eq, and, desc } from "drizzle-orm";
import {
  biography as biographyTable,
  biographyEntry as biographyEntryTable,
  angehoerigeAccess,
} from "@aivio/db";

export default async function biographyRoutes(fastify: FastifyInstance) {
  const { db } = fastify;

  fastify.get(
    "/api/v1/clients/:id/biography",
    {
      onRequest: [(fastify as any).authenticate],
      schema: {
        params: {
          type: "object",
          properties: { id: { type: "string" } },
          required: ["id"],
        },
        response: {
          200: {
            type: "object",
            properties: {
              id: { type: "string" },
              clientId: { type: "string" },
              lebensgeschichte: { type: ["string", "null"] },
              vorlieben: { type: ["array", "null"], items: { type: "string" } },
              ressourcen: { type: ["string", "null"] },
              kommunikation: { type: ["string", "null"] },
              sozialesNetz: { type: ["string", "null"] },
              entries: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    feld: { type: "string" },
                    inhalt: { type: "string" },
                    autorTyp: { type: "string" },
                    timestamp: { type: "string" },
                  },
                },
              },
            },
          },
          403: { type: "object", properties: { error: { type: "string" } } },
          404: { type: "object", properties: { error: { type: "string" } } },
        },
      },
    },
    async (request: any, reply: any) => {
      const { id: clientId } = request.params;
      const tenantId = request.user.tenantId;

      const [biography] = await db
        .select()
        .from(biographyTable)
        .where(and(eq(biographyTable.clientId, clientId), eq(biographyTable.tenantId, tenantId)))
        .limit(1);

      if (!biography) {
        return reply.status(404).send({ error: "Biography not found" });
      }

      const entries = await db
        .select()
        .from(biographyEntryTable)
        .where(eq(biographyEntryTable.biographyId, biography.id!))
        .orderBy(desc(biographyEntryTable.timestamp));

      return reply.send({
        id: biography.id,
        clientId: biography.clientId,
        lebensgeschichte: biography.lebensgeschichte || null,
        vorlieben: biography.vorlieben || null,
        ressourcen: biography.ressourcen || null,
        kommunikation: biography.kommunikation || null,
        sozialesNetz: biography.sozialesNetz || null,
        entries: entries.map((e: any) => ({
          id: e.id,
          feld: e.feld,
          inhalt: e.inhalt,
          autorTyp: e.autorTyp,
          timestamp: new Date(e.timestamp).toISOString(),
        })),
      });
    }
  );

  fastify.patch(
    "/api/v1/clients/:id/biography/:field",
    {
      onRequest: [(fastify as any).authenticate],
      schema: {
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
            field: {
              type: "string",
              enum: [
                "lebensgeschichte",
                "vorlieben",
                "ressourcen",
                "kommunikation",
                "soziales_netz",
              ],
            },
          },
          required: ["id", "field"],
        },
        body: {
          type: "object",
          properties: { inhalt: { type: "string" } },
          required: ["inhalt"],
        },
        response: {
          200: {
            type: "object",
            properties: {
              success: { type: "boolean" },
              entry: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  feld: { type: "string" },
                  inhalt: { type: "string" },
                  autorTyp: { type: "string" },
                  timestamp: { type: "string" },
                },
              },
            },
          },
          403: { type: "object", properties: { error: { type: "string" } } },
        },
      },
    },
    async (request: any, reply: any) => {
      const { id: clientId, field } = request.params;
      const { inhalt } = request.body;
      const tenantId = request.user.tenantId;

      let [biography] = await db
        .select()
        .from(biographyTable)
        .where(and(eq(biographyTable.clientId, clientId), eq(biographyTable.tenantId, tenantId)))
        .limit(1);

      if (!biography) {
        const [created] = await db
          .insert(biographyTable)
          .values({
            clientId,
            tenantId,
            [field]: inhalt,
          })
          .returning();
        biography = created!;
      } else {
        await db
          .update(biographyTable)
          .set({
            [field]: inhalt,
            updatedAt: new Date(),
          })
          .where(eq(biographyTable.id, biography.id!));
      }

      const [entry] = await db
        .insert(biographyEntryTable)
        .values({
          biographyId: biography.id!,
          feld: field,
          inhalt,
          autorTyp: request.user.role === "family" ? "angehoerige" : "pflegekraft",
        })
        .returning();

      return reply.send({
        success: true,
        entry: {
          id: entry.id,
          feld: entry.feld,
          inhalt: entry.inhalt,
          autorTyp: entry.autorTyp,
          timestamp: new Date(entry.timestamp).toISOString(),
        },
      });
    }
  );

  fastify.post(
    "/api/v1/clients/:id/biography/angehoerige-access",
    {
      onRequest: [(fastify as any).authenticate],
      schema: {
        params: {
          type: "object",
          properties: { id: { type: "string" } },
          required: ["id"],
        },
        body: {
          type: "object",
          properties: {
            email: { type: "string", format: "email" },
            consentDate: { type: "string" },
          },
          required: ["email", "consentDate"],
        },
        response: {
          200: {
            type: "object",
            properties: {
              success: { type: "boolean" },
              access: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  email: { type: "string" },
                  consentDate: { type: "string" },
                },
              },
            },
          },
          403: { type: "object", properties: { error: { type: "string" } } },
        },
      },
    },
    async (request: any, reply: any) => {
      const { id: clientId } = request.params;
      const { email, consentDate } = request.body;
      const tenantId = request.user.tenantId;

      if (!consentDate) {
        return reply.status(403).send({
          error:
            "Zugriff verweigert: consentDate ist erforderlich. Bitte Zustimmung des Klienten dokumentieren.",
        });
      }

      const staffId = request.user.staffId;

      if (!staffId) {
        return reply.status(403).send({
          error:
            "Zugriff verweigert: Nur autorisiertes Personal kann Angehörige-Zugänge erstellen.",
        });
      }

      const [access] = await db
        .insert(angehoerigeAccess)
        .values({
          clientId,
          tenantId,
          email,
          consentDate: new Date(consentDate),
          consentDocumentedBy: staffId,
        })
        .returning();

      return reply.send({
        success: true,
        access: {
          id: access.id,
          email: access.email,
          consentDate: new Date(access.consentDate!).toISOString(),
        },
      });
    }
  );
}
