import { db, gkvDirectory, doctorsDirectory, icd10Codes, adminAuditLog } from "@orai/db";
import { eq, ilike, desc, asc, and, or, sql } from "@orai/db";
import type { FastifyReply, FastifyRequest } from "fastify";
import { requireSuperAdmin } from "../middleware/requireSuperAdmin.js";
import { recordAuditLog } from "../services/audit.service.js";

export async function registerAdminRoutes(fastify: any) {
  // ========== GKV Directory CRUD =========

  // GET /api/v1/admin/gkv-directory - List all GKV entries
  fastify.get(
    "/api/v1/admin/gkv-directory",
    {
      onRequest: [fastify.authenticate, requireSuperAdmin],
      schema: {
        description: "List all GKV directory entries",
        tags: ["Admin", "GKV"],
        querystring: {
          type: "object",
          properties: {
            q: { type: "string" },
            limit: { type: "number", minimum: 1, maximum: 100, default: 20 },
            offset: { type: "number", default: 0 },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const {
          q,
          limit = 20,
          offset = 0,
        } = request.query as {
          q?: string;
          limit?: number;
          offset?: number;
        };

        const conditions = [];
        if (q) {
          const searchQuery = `%${q}%`;
          conditions.push(
            or(
              ilike(gkvDirectory.name, searchQuery),
              ilike(gkvDirectory.shortName, searchQuery),
              ilike(gkvDirectory.ikNummer, searchQuery)
            )
          );
        }

        const query = db.select().from(gkvDirectory);
        const results = await (conditions.length > 0 ? query.where(and(...conditions)) : query)
          .orderBy(desc(gkvDirectory.createdAt))
          .limit(limit)
          .offset(offset);

        const total = await db
          .select({ count: sql<number>`count(*)` })
          .from(gkvDirectory)
          .where(and(...conditions));

        return reply.code(200).send({
          results,
          pagination: {
            limit,
            offset,
            total: Number(total[0]?.count || 0),
          },
        });
      } catch (error) {
        return reply.code(500).send({
          error: {
            code: "LIST_ERROR",
            message: error instanceof Error ? error.message : "Failed to list GKV directory",
          },
        });
      }
    }
  );

  // GET /api/v1/admin/gkv-directory/:id - Get single GKV entry
  fastify.get(
    "/api/v1/admin/gkv-directory/:id",
    {
      onRequest: [fastify.authenticate, requireSuperAdmin],
      schema: {
        description: "Get single GKV entry",
        tags: ["Admin", "GKV"],
        params: {
          type: "object",
          required: ["id"],
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };
        const result = await db.select().from(gkvDirectory).where(eq(gkvDirectory.id, id)).limit(1);

        if (!result.length) {
          return reply
            .code(404)
            .send({ error: { code: "NOT_FOUND", message: "GKV entry not found" } });
        }

        return reply.code(200).send(result[0]);
      } catch (error) {
        return reply.code(500).send({
          error: {
            code: "GET_ERROR",
            message: error instanceof Error ? error.message : "Failed to get GKV entry",
          },
        });
      }
    }
  );

  // POST /api/v1/admin/gkv-directory - Create GKV entry
  fastify.post(
    "/api/v1/admin/gkv-directory",
    {
      onRequest: [fastify.authenticate, requireSuperAdmin],
      schema: {
        description: "Create new GKV entry",
        tags: ["Admin", "GKV"],
        body: {
          type: "object",
          required: ["name"],
          properties: {
            name: { type: "string" },
            shortName: { type: "string" },
            ikNummer: { type: "string" },
            type: { type: "string" },
            street: { type: "string" },
            postalCode: { type: "string" },
            city: { type: "string" },
            active: { type: "boolean", default: true },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = request.body as any;
        const user = request.user;

        const result = await db
          .insert(gkvDirectory)
          .values({
            name: body.name,
            shortName: body.shortName,
            ikNummer: body.ikNummer,
            type: body.type,
            street: body.street,
            postalCode: body.postalCode,
            city: body.city,
            active: body.active ?? true,
          })
          .returning();

        await recordAuditLog({
          entityType: "gkv_directory",
          entityId: result[0].id,
          changedByUserId: user?.id,
          action: "CREATE",
          newValues: result[0],
          ipAddress: request.ip,
        });

        return reply.code(201).send(result[0]);
      } catch (error) {
        return reply.code(500).send({
          error: {
            code: "CREATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to create GKV entry",
          },
        });
      }
    }
  );

  // PATCH /api/v1/admin/gkv-directory/:id - Update GKV entry
  fastify.patch(
    "/api/v1/admin/gkv-directory/:id",
    {
      onRequest: [fastify.authenticate, requireSuperAdmin],
      schema: {
        description: "Update GKV entry",
        tags: ["Admin", "GKV"],
        params: {
          type: "object",
          required: ["id"],
          properties: { id: { type: "string" } },
        },
        body: {
          type: "object",
          properties: {
            name: { type: "string" },
            shortName: { type: "string" },
            ikNummer: { type: "string" },
            type: { type: "string" },
            street: { type: "string" },
            postalCode: { type: "string" },
            city: { type: "string" },
            active: { type: "boolean" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };
        const body = request.body as any;
        const user = request.user;

        const oldRecord = await db
          .select()
          .from(gkvDirectory)
          .where(eq(gkvDirectory.id, id))
          .limit(1);
        if (!oldRecord.length) {
          return reply
            .code(404)
            .send({ error: { code: "NOT_FOUND", message: "GKV entry not found" } });
        }

        const result = await db
          .update(gkvDirectory)
          .set({
            name: body.name,
            shortName: body.shortName,
            ikNummer: body.ikNummer,
            type: body.type,
            street: body.street,
            postalCode: body.postalCode,
            city: body.city,
            active: body.active,
            updatedAt: new Date(),
          })
          .where(eq(gkvDirectory.id, id))
          .returning();

        await recordAuditLog({
          entityType: "gkv_directory",
          entityId: id,
          changedByUserId: user?.id,
          action: "UPDATE",
          oldValues: oldRecord[0],
          newValues: result[0],
          ipAddress: request.ip,
        });

        return reply.code(200).send(result[0]);
      } catch (error) {
        return reply.code(500).send({
          error: {
            code: "UPDATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to update GKV entry",
          },
        });
      }
    }
  );

  // DELETE /api/v1/admin/gkv-directory/:id - Delete GKV entry
  fastify.delete(
    "/api/v1/admin/gkv-directory/:id",
    {
      onRequest: [fastify.authenticate, requireSuperAdmin],
      schema: {
        description: "Delete GKV entry",
        tags: ["Admin", "GKV"],
        params: {
          type: "object",
          required: ["id"],
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };
        const user = request.user;

        const oldRecord = await db
          .select()
          .from(gkvDirectory)
          .where(eq(gkvDirectory.id, id))
          .limit(1);
        if (!oldRecord.length) {
          return reply
            .code(404)
            .send({ error: { code: "NOT_FOUND", message: "GKV entry not found" } });
        }

        await db.delete(gkvDirectory).where(eq(gkvDirectory.id, id));

        await recordAuditLog({
          entityType: "gkv_directory",
          entityId: id,
          changedByUserId: user?.id,
          action: "DELETE",
          oldValues: oldRecord[0],
          ipAddress: request.ip,
        });

        return reply.code(204).send();
      } catch (error) {
        return reply.code(500).send({
          error: {
            code: "DELETE_ERROR",
            message: error instanceof Error ? error.message : "Failed to delete GKV entry",
          },
        });
      }
    }
  );

  // ========== Doctors Directory CRUD =========

  // GET /api/v1/admin/doctors-directory - List all doctors
  fastify.get(
    "/api/v1/admin/doctors-directory",
    {
      onRequest: [fastify.authenticate, requireSuperAdmin],
      schema: {
        description: "List all doctors directory entries",
        tags: ["Admin", "Doctors"],
        querystring: {
          type: "object",
          properties: {
            q: { type: "string" },
            limit: { type: "number", minimum: 1, maximum: 100, default: 20 },
            offset: { type: "number", default: 0 },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const {
          q,
          limit = 20,
          offset = 0,
        } = request.query as {
          q?: string;
          limit?: number;
          offset?: number;
        };

        const conditions = [];
        if (q) {
          const searchQuery = `%${q}%`;
          conditions.push(
            or(
              ilike(doctorsDirectory.nachname, searchQuery),
              ilike(doctorsDirectory.vorname, searchQuery),
              ilike(doctorsDirectory.praxisName, searchQuery)
            )
          );
        }

        const query = db.select().from(doctorsDirectory);
        const results = await (conditions.length > 0 ? query.where(and(...conditions)) : query)
          .orderBy(desc(doctorsDirectory.createdAt))
          .limit(limit)
          .offset(offset);

        const total = await db
          .select({ count: sql<number>`count(*)` })
          .from(doctorsDirectory)
          .where(and(...conditions));

        return reply.code(200).send({
          results,
          pagination: {
            limit,
            offset,
            total: Number(total[0]?.count || 0),
          },
        });
      } catch (error) {
        return reply.code(500).send({
          error: {
            code: "LIST_ERROR",
            message: error instanceof Error ? error.message : "Failed to list doctors directory",
          },
        });
      }
    }
  );

  // POST /api/v1/admin/doctors-directory - Create doctor entry
  fastify.post(
    "/api/v1/admin/doctors-directory",
    {
      onRequest: [fastify.authenticate, requireSuperAdmin],
      schema: {
        description: "Create new doctor entry",
        tags: ["Admin", "Doctors"],
        body: {
          type: "object",
          required: ["nachname", "vorname"],
          properties: {
            lanr: { type: "string" },
            bsnr: { type: "string" },
            nachname: { type: "string" },
            vorname: { type: "string" },
            praxisName: { type: "string" },
            fachgebiet: { type: "string" },
            street: { type: "string" },
            postalCode: { type: "string" },
            city: { type: "string" },
            phone: { type: "string" },
            titel: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = request.body as any;
        const user = request.user;

        const result = await db
          .insert(doctorsDirectory)
          .values({
            lanr: body.lanr,
            bsnr: body.bsnr,
            nachname: body.nachname,
            vorname: body.vorname,
            titel: body.titel,
            praxisName: body.praxisName,
            fachgebiet: body.fachgebiet,
            street: body.street,
            postalCode: body.postalCode,
            city: body.city,
            phone: body.phone,
          })
          .returning();

        await recordAuditLog({
          entityType: "doctors_directory",
          entityId: result[0].id,
          changedByUserId: user?.id,
          action: "CREATE",
          newValues: result[0],
          ipAddress: request.ip,
        });

        return reply.code(201).send(result[0]);
      } catch (error) {
        return reply.code(500).send({
          error: {
            code: "CREATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to create doctor entry",
          },
        });
      }
    }
  );

  // ========== ICD-10 Codes CRUD =========

  // GET /api/v1/admin/icd10-codes - List ICD-10 codes
  fastify.get(
    "/api/v1/admin/icd10-codes",
    {
      onRequest: [fastify.authenticate, requireSuperAdmin],
      schema: {
        description: "List ICD-10 codes",
        tags: ["Admin", "ICD-10"],
        querystring: {
          type: "object",
          properties: {
            q: { type: "string" },
            limit: { type: "number", minimum: 1, maximum: 100, default: 20 },
            offset: { type: "number", default: 0 },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const {
          q,
          limit = 20,
          offset = 0,
        } = request.query as {
          q?: string;
          limit?: number;
          offset?: number;
        };

        const conditions = [];
        if (q) {
          const searchQuery = `%${q}%`;
          conditions.push(
            or(ilike(icd10Codes.code, searchQuery), ilike(icd10Codes.description, searchQuery))
          );
        }

        const query = db.select().from(icd10Codes);
        const results = await (conditions.length > 0 ? query.where(and(...conditions)) : query)
          .orderBy(asc(icd10Codes.code))
          .limit(limit)
          .offset(offset);

        return reply.code(200).send({ results });
      } catch (error) {
        return reply.code(500).send({
          error: {
            code: "LIST_ERROR",
            message: error instanceof Error ? error.message : "Failed to list ICD-10 codes",
          },
        });
      }
    }
  );

  // POST /api/v1/admin/icd10-codes - Create ICD-10 code
  fastify.post(
    "/api/v1/admin/icd10-codes",
    {
      onRequest: [fastify.authenticate, requireSuperAdmin],
      schema: {
        description: "Create new ICD-10 code",
        tags: ["Admin", "ICD-10"],
        body: {
          type: "object",
          required: ["code", "description"],
          properties: {
            code: { type: "string" },
            description: { type: "string" },
            descriptionEn: { type: "string" },
            chapter: { type: "string" },
            validityStatus: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = request.body as any;
        const user = request.user;

        const result = await db
          .insert(icd10Codes)
          .values({
            code: body.code,
            description: body.description,
            descriptionEn: body.descriptionEn,
            chapter: body.chapter,
            validityStatus: body.validityStatus,
          })
          .returning();

        await recordAuditLog({
          entityType: "icd10_codes",
          entityId: result[0].code,
          changedByUserId: user?.id,
          action: "CREATE",
          newValues: result[0],
          ipAddress: request.ip,
        });

        return reply.code(201).send(result[0]);
      } catch (error) {
        return reply.code(500).send({
          error: {
            code: "CREATE_ERROR",
            message: error instanceof Error ? error.message : "Failed to create ICD-10 code",
          },
        });
      }
    }
  );

  // ========== Audit Log =========

  // GET /api/v1/admin/audit-log - Get audit log entries
  fastify.get(
    "/api/v1/admin/audit-log",
    {
      onRequest: [fastify.authenticate, requireSuperAdmin],
      schema: {
        description: "Get admin audit log entries",
        tags: ["Admin", "Audit"],
        querystring: {
          type: "object",
          properties: {
            entityType: { type: "string" },
            entityId: { type: "string" },
            limit: { type: "number", minimum: 1, maximum: 100, default: 50 },
            offset: { type: "number", default: 0 },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const {
          entityType,
          entityId,
          limit = 50,
          offset = 0,
        } = request.query as {
          entityType?: string;
          entityId?: string;
          limit?: number;
          offset?: number;
        };

        const conditions = [];
        if (entityType) {
          conditions.push(eq(adminAuditLog.entityType, entityType));
        }
        if (entityId) {
          conditions.push(eq(adminAuditLog.entityId, entityId));
        }

        const query = db.select().from(adminAuditLog);
        const results = await (conditions.length > 0 ? query.where(and(...conditions)) : query)
          .orderBy(desc(adminAuditLog.createdAt))
          .limit(limit)
          .offset(offset);

        return reply.code(200).send({ results });
      } catch (error) {
        return reply.code(500).send({
          error: {
            code: "LIST_ERROR",
            message: error instanceof Error ? error.message : "Failed to list audit log",
          },
        });
      }
    }
  );
}
