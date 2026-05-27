// @ts-nocheck
import { asTenantId, createTenantDb } from "@aivio/db";
import { careInterruptions, patients, staff, tours, visits } from "@aivio/db";
import { and, asc, eq, isNull, leftJoin, or, sql } from "@aivio/db";
import { z } from "zod";
import { autoAssignService } from "../services/auto-assign.js";
import { checkEventsService } from "../services/check-events.js";
import { broadcast } from "../services/sse-broker.js";

const checkEventSchema = z.object({
  clientTimestamp: z.string().datetime().optional(),
  gpsLat: z.number().optional(),
  gpsLng: z.number().optional(),
  deviceId: z.string().optional(),
});

const assignVisitSchema = z.object({
  tourId: z.string().uuid().nullable(),
});

const _reorderVisitsSchema = z.object({
  visitIds: z.array(z.string().uuid()).min(1),
});

export async function visitsRoutes(fastify: any) {
  // GET /v1/visits — list visits with optional filters (unassigned pinboard panel)
  fastify.get(
    "/v1/visits",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "List visits. Use status=unassigned to get the pinboard left panel (tourId IS NULL).",
        tags: ["Tours"],
        querystring: {
          type: "object",
          properties: {
            date: {
              type: "string",
              description: "YYYY-MM-DD — filters by scheduled_at::date",
            },
            status: {
              type: "string",
              enum: ["unassigned", "scheduled", "in_progress", "completed", "cancelled", "missed"],
            },
            staffId: { type: "string" },
          },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { date, status, staffId } = request.query as {
        date?: string;
        status?: string;
        staffId?: string;
      };

      const db = await createTenantDb(asTenantId(tenantId));
      const conditions: any[] = [eq(visits.tenantId, tenantId)];

      if (date) {
        conditions.push(sql`${visits.scheduledAt}::date = ${date}::date`);
      }

      if (status === "unassigned") {
        conditions.push(isNull(visits.tourId));
      } else if (status) {
        conditions.push(eq(visits.status, status as any));
      }

      // Build subquery to exclude visits for patients with active care interruptions
      const activeInterruptionSubquery = sql`
        EXISTS (
          SELECT 1 FROM care_interruptions ci
          INNER JOIN patients p ON p.id = ci.patient_id
          WHERE p.id = visits.patient_id
            AND ci.tenant_id = ${tenantId}
            AND ci.start_date <= CURRENT_DATE
            AND (ci.end_date IS NULL OR ci.end_date > CURRENT_DATE)
        )
      `;

      let query: any;
      if (staffId) {
        // LEFT JOIN with tours + post-filter: visit.staffId === staffId || tour.staffId === staffId
        const allVisits = await db
          .select()
          .from(visits)
          .leftJoin(tours, eq(visits.tourId, tours.id))
          .where(
            and(
              ...conditions,
              sql`NOT EXISTS (
                SELECT 1 FROM care_interruptions ci
                INNER JOIN patients p ON p.id = ci.patient_id
                WHERE p.id = visits.patient_id
                  AND ci.tenant_id = ${tenantId}
                  AND ci.start_date <= CURRENT_DATE
                  AND (ci.end_date IS NULL OR ci.end_date > CURRENT_DATE)
              )` as any
            )
          )
          .orderBy(asc(visits.sortOrder), asc(visits.scheduledAt));

        // Post-filter: keep visits where staff matches (either via visit.staffId or tour.staffId)
        const result = allVisits
          .filter((row: any) => {
            const visitStaffId = row.visits.staffId;
            const tourStaffId = row.tours?.staffId;
            return visitStaffId === staffId || tourStaffId === staffId;
          })
          .map((row: any) => row.visits);

        return reply.send(result);
      }

      const result = await db
        .select()
        .from(visits)
        .where(
          and(
            ...conditions,
            sql`NOT EXISTS (
              SELECT 1 FROM care_interruptions ci
              INNER JOIN patients p ON p.id = ci.patient_id
              WHERE p.id = visits.patient_id
                AND ci.tenant_id = ${tenantId}
                AND ci.start_date <= CURRENT_DATE
                AND (ci.end_date IS NULL OR ci.end_date > CURRENT_DATE)
            )` as any
          )
        )
        .orderBy(asc(visits.sortOrder), asc(visits.scheduledAt));

      return reply.send(result);
    }
  );

  // PATCH /v1/visits/:id — assign or unassign a visit from a tour
  fastify.patch(
    "/v1/visits/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Assign or unassign a visit from a tour. Returns visit + qualificationStatus.",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        body: {
          type: "object",
          required: ["tourId"],
          properties: {
            tourId: {
              type: ["string", "null"],
              description: "UUID of tour to assign, or null to unassign",
            },
          },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const visitId = request.params.id;
      let data: { tourId: string | null | undefined };
      try {
        data = assignVisitSchema.parse(request.body) as {
          tourId: string | null | undefined;
        };
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }

      const db = await createTenantDb(asTenantId(tenantId));

      const [visit] = await db
        .select()
        .from(visits)
        .where(and(eq(visits.id, visitId), eq(visits.tenantId, tenantId)));

      if (!visit) {
        return reply.status(404).send({ error: "Visit not found" });
      }

      // Verify target tour belongs to this tenant (if assigning)
      let tourStaffId: string | null = null;
      if (data.tourId) {
        const [tour] = await db
          .select()
          .from(tours)
          .where(
            and(eq(tours.id, data.tourId), eq(tours.tenantId, tenantId), isNull(tours.deletedAt))
          );
        if (!tour) {
          return reply.status(404).send({ error: "Tour not found" });
        }
        tourStaffId = tour.staffId;
      }

      const [updatedVisit] = await db
        .update(visits)
        .set({ tourId: data.tourId, updatedAt: new Date() } as any)
        .where(and(eq(visits.id, visitId), eq(visits.tenantId, tenantId)))
        .returning();

      // Qualification check: compare tour staff qualifications against a minimal threshold
      let qualificationStatus: {
        status: "ok" | "warning" | "blocked";
        reasons: string[];
      } = {
        status: "ok",
        reasons: [],
      };

      if (tourStaffId) {
        const [staffMember] = await db
          .select()
          .from(staff)
          .where(and(eq(staff.id, tourStaffId), eq(staff.tenantId, tenantId)));

        if (staffMember) {
          const qualifications = staffMember.qualifications ?? [];
          if (qualifications.length === 0) {
            qualificationStatus = {
              status: "warning",
              reasons: ["Mitarbeiter hat keine hinterlegten Qualifikationen"],
            };
          }
        }
      }

      const eventType = data.tourId ? "visit:assigned" : "visit:unassigned";
      broadcast(tenantId, {
        type: eventType,
        data: { visit: updatedVisit, qualificationStatus },
      });

      return reply.send({ visit: updatedVisit, qualificationStatus });
    }
  );

  // POST /v1/visits/:id/checkin
  fastify.post(
    "/v1/visits/:id/checkin",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Check in at a visit (records GPS + timestamp, updates visit status)",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        body: {
          type: "object",
          properties: {
            clientTimestamp: { type: "string", format: "date-time" },
            gpsLat: { type: "number" },
            gpsLng: { type: "number" },
            deviceId: { type: "string" },
          },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const visitId = request.params.id;
      const db = await createTenantDb(asTenantId(tenantId));

      const [visit] = await db
        .select()
        .from(visits)
        .where(and(eq(visits.id, visitId), eq(visits.tenantId, tenantId)));

      if (!visit) {
        return reply.status(404).send({ error: "Visit not found" });
      }

      try {
        const data = checkEventSchema.parse(request.body);
        const clientTs = data.clientTimestamp ? new Date(data.clientTimestamp) : new Date();

        await db
          .update(visits)
          .set({
            actualCheckinAt: clientTs,
            status: "in_progress",
            updatedAt: new Date(),
          } as any)
          .where(and(eq(visits.id, visitId), eq(visits.tenantId, tenantId)));

        const event = await checkEventsService.createCheckEvent(tenantId, {
          visitId,
          type: "check_in",
          clientTimestamp: clientTs,
          gpsLat: data.gpsLat,
          gpsLng: data.gpsLng,
          deviceId: data.deviceId,
        } as any);

        broadcast(tenantId, {
          type: "visit:checkin",
          data: { visitId, checkEvent: event },
        });

        return reply.status(201).send(event);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // POST /v1/visits/:id/checkout
  fastify.post(
    "/v1/visits/:id/checkout",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Check out from a visit (records GPS + timestamp, marks visit completed)",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        body: {
          type: "object",
          properties: {
            clientTimestamp: { type: "string", format: "date-time" },
            gpsLat: { type: "number" },
            gpsLng: { type: "number" },
            deviceId: { type: "string" },
          },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const visitId = request.params.id;
      const db = await createTenantDb(asTenantId(tenantId));

      const [visit] = await db
        .select()
        .from(visits)
        .where(and(eq(visits.id, visitId), eq(visits.tenantId, tenantId)));

      if (!visit) {
        return reply.status(404).send({ error: "Visit not found" });
      }

      try {
        const data = checkEventSchema.parse(request.body);
        const clientTs = data.clientTimestamp ? new Date(data.clientTimestamp) : new Date();

        await db
          .update(visits)
          .set({
            actualCheckoutAt: clientTs,
            status: "completed",
            updatedAt: new Date(),
          } as any)
          .where(and(eq(visits.id, visitId), eq(visits.tenantId, tenantId)));

        const event = await checkEventsService.createCheckEvent(tenantId, {
          visitId,
          type: "check_out",
          clientTimestamp: clientTs,
          gpsLat: data.gpsLat,
          gpsLng: data.gpsLng,
          deviceId: data.deviceId,
        } as any);

        broadcast(tenantId, {
          type: "visit:checkout",
          data: { visitId, checkEvent: event },
        });

        return reply.status(201).send(event);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  // GET /v1/visits/:id/recommendation — KI-Einsatz-Empfehlung beim Aufheben
  fastify.get(
    "/v1/visits/:id/recommendation",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description:
          "KI-Einsatz-Empfehlung: returns top-3 tour slot recommendations for an unassigned " +
          "visit, ranked by Deckungsbeitrag (revenue minus travel costs). " +
          "Use after unassigning a visit (PATCH /v1/visits/:id with tourId=null).",
        tags: ["Tours"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
          required: ["id"],
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const recommendations = await autoAssignService.getVisitRecommendation(
          tenantId,
          request.params.id
        );
        return reply.send({ recommendations });
      } catch (err) {
        if ((err as Error).message.includes("not found")) {
          return reply.status(404).send({ error: "Visit not found" });
        }
        return reply.status(400).send({ error: String(err) });
      }
    }
  );
}
