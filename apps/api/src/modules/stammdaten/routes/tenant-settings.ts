// @ts-nocheck
import {
  and,
  db,
  eq,
  leistungskomplexe,
  privatleistungen,
  tenantConfig,
  tenantLeistungskomplexOverrides,
  tenants,
} from "@orai/db";
import type { FastifyReply, FastifyRequest } from "fastify";
import { getPresignedUrl, uploadFile } from "../../documentation/services/storage.js";
import { TenantSettingsUpdateSchema } from "../../../schemas/stammdaten.js";

export async function registerTenantSettingsRoutes(fastify: any) {
  // GET /api/v1/settings/tenant — tenant info + config merged
  fastify.get(
    "/api/v1/settings/tenant",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;

        const [tenant] = await db.select().from(tenants).where(eq(tenants.id, tenantId));

        if (!tenant)
          return reply.code(404).send({
            error: { code: "NOT_FOUND", message: "Tenant not found" },
          });

        const [config] = await db
          .select()
          .from(tenantConfig)
          .where(eq(tenantConfig.tenantId, tenantId));

        return reply.send({
          id: tenant.id,
          name: tenant.name,
          bundesland: tenant.bundesland,
          ikNummer: tenant.ikNummer,
          kimAddress: tenant.kimAddress,
          tiGatewayProvider: tenant.tiGatewayProvider,
          smcbCardId: tenant.smcbCardId,
          approvedKassen: tenant.approvedKassen,
          billingAgencyName: tenant.billingAgencyName,
          billingAgencyIk: tenant.billingAgencyIk,
          config: config ?? null,
          leistungsgrundlagen: config?.leistungsgrundlagen ?? ["sgb_xi", "sgb_v"],
        });
      } catch (err) {
        return reply.code(500).send({
          error: { code: "SERVER_ERROR", message: "Fehler beim Laden" },
        });
      }
    }
  );

  // PUT /api/v1/settings/tenant/config — upsert Organisationsdaten (+ name/ikNummer + TI connectivity on tenants table)
  fastify.put(
    "/api/v1/settings/tenant/config",
    {
      onRequest: [fastify.authenticate],
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const body = request.body as Record<string, unknown>;

        const parseResult = TenantSettingsUpdateSchema.safeParse(body);
        if (!parseResult.success) {
          return reply.code(400).send({
            error: {
              code: "VALIDATION_ERROR",
              message: "Ungültige Eingabedaten",
              fields: parseResult.error.flatten().fieldErrors,
            },
          });
        }

        const validated = parseResult.data;

        const [tenantCheck] = await db.select().from(tenants).where(eq(tenants.id, tenantId));

        if (!tenantCheck) {
          return reply.code(404).send({
            error: { code: "NOT_FOUND", message: "Tenant not found" },
          });
        }

        const tenantUpdates: Record<string, unknown> = {};
        if (validated.name !== undefined) tenantUpdates.name = validated.name;
        if (validated.ikNummer !== undefined) tenantUpdates.ikNummer = validated.ikNummer;
        if (validated.kimAddress !== undefined) tenantUpdates.kimAddress = validated.kimAddress;
        if (validated.tiGatewayProvider !== undefined)
          tenantUpdates.tiGatewayProvider = validated.tiGatewayProvider;
        if (validated.smcbCardId !== undefined) tenantUpdates.smcbCardId = validated.smcbCardId;
        if (validated.approvedKassen !== undefined)
          tenantUpdates.approvedKassen = validated.approvedKassen;
        if (validated.billingAgencyName !== undefined)
          tenantUpdates.billingAgencyName = validated.billingAgencyName;
        if (validated.billingAgencyIk !== undefined)
          tenantUpdates.billingAgencyIk = validated.billingAgencyIk;
        if (Object.keys(tenantUpdates).length > 0) {
          const tenantResult = await db
            .update(tenants)
            .set(tenantUpdates)
            .where(eq(tenants.id, tenantId));
          if (tenantResult.rowCount === 0) {
            return reply.code(500).send({
              error: {
                code: "SERVER_ERROR",
                message: "Fehler beim Speichern der Tenant-Daten",
              },
            });
          }
        }

        const configUpdates: Record<string, unknown> = {};
        if (validated.logoUrl !== undefined) configUpdates.logoUrl = validated.logoUrl;
        if (validated.strasseHausnummer !== undefined)
          configUpdates.strasseHausnummer = validated.strasseHausnummer;
        if (validated.plzOrt !== undefined) configUpdates.plzOrt = validated.plzOrt;
        if (validated.telefon !== undefined) configUpdates.telefon = validated.telefon;
        if (validated.email !== undefined) configUpdates.email = validated.email;
        if (validated.datenschutzbeauftragterName !== undefined)
          configUpdates.datenschutzbeauftragterName = validated.datenschutzbeauftragterName;
        if (validated.datenschutzbeauftragterEmail !== undefined)
          configUpdates.datenschutzbeauftragterEmail = validated.datenschutzbeauftragterEmail;
        if (validated.agentsEnabled !== undefined)
          configUpdates.agentsEnabled = validated.agentsEnabled;

        const [existingConfig] = await db
          .select({ tenantId: tenantConfig.tenantId })
          .from(tenantConfig)
          .where(eq(tenantConfig.tenantId, tenantId));

        if (existingConfig) {
          if (Object.keys(configUpdates).length > 0) {
            const configResult = await db
              .update(tenantConfig)
              .set({ ...configUpdates, updatedAt: new Date() })
              .where(eq(tenantConfig.tenantId, tenantId));
            if (configResult.rowCount === 0) {
              return reply.code(500).send({
                error: {
                  code: "SERVER_ERROR",
                  message: "Fehler beim Speichern der Konfiguration",
                },
              });
            }
          }
        } else {
          const insertResult = await db.insert(tenantConfig).values({ tenantId, ...configUpdates });
          if (insertResult.rowCount === 0) {
            return reply.code(500).send({
              error: {
                code: "SERVER_ERROR",
                message: "Fehler beim Erstellen der Konfiguration",
              },
            });
          }
        }

        const [updatedTenant] = await db.select().from(tenants).where(eq(tenants.id, tenantId));

        const [updatedConfig] = await db
          .select()
          .from(tenantConfig)
          .where(eq(tenantConfig.tenantId, tenantId));

        return reply.send({
          id: updatedTenant.id,
          name: updatedTenant.name,
          bundesland: updatedTenant.bundesland,
          ikNummer: updatedTenant.ikNummer,
          kimAddress: updatedTenant.kimAddress,
          tiGatewayProvider: updatedTenant.tiGatewayProvider,
          smcbCardId: updatedTenant.smcbCardId,
          approvedKassen: updatedTenant.approvedKassen,
          billingAgencyName: updatedTenant.billingAgencyName,
          billingAgencyIk: updatedTenant.billingAgencyIk,
          config: updatedConfig ?? null,
          leistungsgrundlagen: updatedConfig?.leistungsgrundlagen ?? ["sgb_xi", "sgb_v"],
        });
      } catch (err) {
        console.error("Error updating tenant config:", err);
        return reply.code(500).send({
          error: { code: "SERVER_ERROR", message: "Fehler beim Speichern" },
        });
      }
    }
  );

  // GET /api/v1/settings/tenant/leistungskomplexe — full catalog with isAktiviert flag
  fastify.get(
    "/api/v1/settings/tenant/leistungskomplexe",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;

        const [tenant] = await db
          .select({ bundesland: tenants.bundesland })
          .from(tenants)
          .where(eq(tenants.id, tenantId));

        if (!tenant)
          return reply.code(404).send({
            error: { code: "NOT_FOUND", message: "Tenant not found" },
          });

        const [config] = await db
          .select({
            aktivierteLkIds: tenantConfig.aktivierteLkIds,
            leistungsgrundlagen: tenantConfig.leistungsgrundlagen,
          })
          .from(tenantConfig)
          .where(eq(tenantConfig.tenantId, tenantId));

        const aktivierte = config?.aktivierteLkIds ?? [];
        const grundlagen = config?.leistungsgrundlagen ?? ["sgb_xi", "sgb_v"];

        const catalog = await db
          .select()
          .from(leistungskomplexe)
          .where(eq(leistungskomplexe.bundesland, tenant.bundesland));

        const overrides = await db
          .select()
          .from(tenantLeistungskomplexOverrides)
          .where(eq(tenantLeistungskomplexOverrides.tenantId, tenantId));

        const overrideMap = new Map(overrides.map((o) => [o.lkId, o]));

        let result = catalog.map((lk) => {
          const override = overrideMap.get(lk.id);
          const customTimeMinutes = override?.customTimeMinutes ?? null;
          const effectiveTimeMinutes = customTimeMinutes ?? lk.timeMinutes;

          return {
            ...lk,
            isAktiviert: aktivierte.includes(lk.id),
            customTimeMinutes,
            effectiveTimeMinutes,
          };
        });

        if (grundlagen.includes("privat")) {
          const privatleistungenList = await db
            .select()
            .from(privatleistungen)
            .where(eq(privatleistungen.tenantId, tenantId));
          result = result.concat(
            privatleistungenList.map((pl) => ({
              id: pl.id,
              lkNumber: null,
              name: pl.name,
              description: pl.description,
              sgbType: "privat" as const,
              isAktiviert: pl.isAktiviert,
              basePriceCents: pl.basePriceCents,
              unitType: pl.unitType,
              timeMinutes: pl.timeMinutes,
              customTimeMinutes: null,
              effectiveTimeMinutes: pl.timeMinutes ?? 0,
              isPrivat: true,
            }))
          );
        }

        return reply.send(result);
      } catch (err) {
        return reply.code(500).send({
          error: { code: "SERVER_ERROR", message: "Fehler beim Laden" },
        });
      }
    }
  );

  // PATCH /api/v1/settings/tenant/leistungskomplexe — save activated IDs
  fastify.patch(
    "/api/v1/settings/tenant/leistungskomplexe",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: "object",
          required: ["aktivierteLkIds"],
          properties: {
            aktivierteLkIds: { type: "array", items: { type: "string" } },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { aktivierteLkIds } = request.body as {
          aktivierteLkIds: string[];
        };

        const [existing] = await db
          .select({ tenantId: tenantConfig.tenantId })
          .from(tenantConfig)
          .where(eq(tenantConfig.tenantId, tenantId));

        if (existing) {
          await db
            .update(tenantConfig)
            .set({ aktivierteLkIds, updatedAt: new Date() })
            .where(eq(tenantConfig.tenantId, tenantId));
        } else {
          await db.insert(tenantConfig).values({ tenantId, aktivierteLkIds });
        }

        return reply.send({ aktivierteLkIds });
      } catch (err) {
        return reply.code(500).send({
          error: { code: "SERVER_ERROR", message: "Fehler beim Speichern" },
        });
      }
    }
  );

  // PATCH /api/v1/settings/tenant/leistungskomplexe/:lkId/time — set custom time override
  fastify.patch(
    "/api/v1/settings/tenant/leistungskomplexe/:lkId/time",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: {
          type: "object",
          required: ["lkId"],
          properties: {
            lkId: { type: "string" },
          },
        },
        body: {
          type: "object",
          required: ["customTimeMinutes"],
          properties: {
            customTimeMinutes: { type: "integer", nullable: true },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;
        const { lkId } = request.params as { lkId: string };
        const { customTimeMinutes } = request.body as {
          customTimeMinutes: number | null;
        };

        const [tenant] = await db
          .select({ bundesland: tenants.bundesland })
          .from(tenants)
          .where(eq(tenants.id, tenantId));

        if (!tenant) {
          return reply.code(404).send({
            error: { code: "NOT_FOUND", message: "Tenant not found" },
          });
        }

        const [lk] = await db
          .select()
          .from(leistungskomplexe)
          .where(
            and(eq(leistungskomplexe.id, lkId), eq(leistungskomplexe.bundesland, tenant.bundesland))
          );

        if (!lk) {
          return reply.code(404).send({
            error: {
              code: "NOT_FOUND",
              message: "Leistungskomplex not found",
            },
          });
        }

        const [config] = await db
          .select({ aktivierteLkIds: tenantConfig.aktivierteLkIds })
          .from(tenantConfig)
          .where(eq(tenantConfig.tenantId, tenantId));

        const aktivierte = config?.aktivierteLkIds ?? [];
        if (!aktivierte.includes(lkId)) {
          return reply.code(400).send({
            error: {
              code: "BAD_REQUEST",
              message: "Leistungskomplex ist für diesen Mandanten nicht aktiviert",
            },
          });
        }

        if (customTimeMinutes === null || customTimeMinutes === undefined) {
          await db
            .delete(tenantLeistungskomplexOverrides)
            .where(
              and(
                eq(tenantLeistungskomplexOverrides.tenantId, tenantId),
                eq(tenantLeistungskomplexOverrides.lkId, lkId)
              )
            );
        } else {
          const [existingOverride] = await db
            .select()
            .from(tenantLeistungskomplexOverrides)
            .where(
              and(
                eq(tenantLeistungskomplexOverrides.tenantId, tenantId),
                eq(tenantLeistungskomplexOverrides.lkId, lkId)
              )
            );

          if (existingOverride) {
            await db
              .update(tenantLeistungskomplexOverrides)
              .set({
                customTimeMinutes,
                updatedAt: new Date(),
              })
              .where(
                and(
                  eq(tenantLeistungskomplexOverrides.tenantId, tenantId),
                  eq(tenantLeistungskomplexOverrides.lkId, lkId)
                )
              );
          } else {
            await db.insert(tenantLeistungskomplexOverrides).values({
              tenantId,
              lkId,
              customTimeMinutes,
            });
          }
        }

        return reply.send({
          lkId,
          customTimeMinutes,
          effectiveTimeMinutes: customTimeMinutes ?? lk.timeMinutes,
        });
      } catch (err) {
        console.error("Error setting LK time override:", err);
        return reply.code(500).send({
          error: { code: "SERVER_ERROR", message: "Fehler beim Speichern" },
        });
      }
    }
  );

  // POST /api/v1/settings/tenant/logo — upload tenant logo (multipart/form-data)
  fastify.post(
    "/api/v1/settings/tenant/logo",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const tenantId = (request.user as any).tenantId;

        const data = await request.file();
        if (!data) {
          return reply.code(400).send({
            error: { code: "BAD_REQUEST", message: "No file uploaded" },
          });
        }

        const allowedTypes = ["image/png", "image/jpeg", "image/svg+xml", "image/webp"];
        if (!allowedTypes.includes(data.mimetype)) {
          return reply.code(400).send({
            error: {
              code: "BAD_REQUEST",
              message: "Only PNG, JPEG, SVG, or WebP images are allowed",
            },
          });
        }

        const chunks: Buffer[] = [];
        for await (const chunk of data.file) {
          chunks.push(chunk as Buffer);
        }
        const buffer = Buffer.concat(chunks);

        if (buffer.length > 2 * 1024 * 1024) {
          return reply.code(413).send({
            error: {
              code: "PAYLOAD_TOO_LARGE",
              message: "File size exceeds maximum 2MB limit",
            },
          });
        }

        const fileExtension = data.filename.split(".").pop()?.toLowerCase() ?? "jpg";
        const key = `tenant-logos/${tenantId}/logo.${Date.now()}.${fileExtension}`;

        await uploadFile(key, buffer, data.mimetype);
        const logoUrl = await getPresignedUrl(key, 31536000);

        const [existing] = await db
          .select({ tenantId: tenantConfig.tenantId })
          .from(tenantConfig)
          .where(eq(tenantConfig.tenantId, tenantId));

        if (existing) {
          await db
            .update(tenantConfig)
            .set({ logoUrl, updatedAt: new Date() })
            .where(eq(tenantConfig.tenantId, tenantId));
        } else {
          await db.insert(tenantConfig).values({ tenantId, logoUrl });
        }

        return reply.send({ logoUrl });
      } catch (err) {
        console.error("Error uploading logo:", err);
        return reply.code(500).send({
          error: {
            code: "SERVER_ERROR",
            message: "Fehler beim Hochladen des Logos",
          },
        });
      }
    }
  );
}
