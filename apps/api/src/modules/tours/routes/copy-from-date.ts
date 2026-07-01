import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { createTenantDb, asTenantId, tours, visits, patients, staff } from "@aivio/db";
import { and, eq, isNull, inArray } from "@aivio/db";

const copyFromDateSchema = z.object({
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "targetDate must be YYYY-MM-DD"),
  sourceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "sourceDate must be YYYY-MM-DD"),
});

interface InvalidVisit {
  visitId: string;
  patientName: string;
  reason: "patient_inactive";
}

interface CopiedTourResult {
  tourId: string;
  nurseName: string;
  totalVisits: number;
  invalidVisits: InvalidVisit[];
}

export async function copyFromDateRoutes(fastify: FastifyInstance) {
  fastify.post(
    "/v1/planning/copy-from-date",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Copy tours from a source date to a target date (draft mode)",
        tags: ["Planning"],
        body: {
          type: "object",
          required: ["targetDate", "sourceDate"],
          properties: {
            targetDate: { type: "string" },
            sourceDate: { type: "string" },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              copiedTours: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    tourId: { type: "string" },
                    nurseName: { type: "string" },
                    totalVisits: { type: "number" },
                    invalidVisits: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          visitId: { type: "string" },
                          patientName: { type: "string" },
                          reason: { type: "string" },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          401: {
            type: "object",
            properties: { error: { type: "string" } },
          },
        },
      },
    },
    async (request, reply) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { targetDate, sourceDate } = copyFromDateSchema.parse(request.body);
      const db = await createTenantDb(asTenantId(tenantId));

      // Get tours from source date
      const sourceTours = await db
        .select({ id: tours.id, staffId: tours.staffId, vehicleId: (tours as any).vehicleId })
        .from(tours)
        .where(
          and(eq(tours.tenantId, tenantId), eq(tours.date, sourceDate), isNull(tours.deletedAt))
        );

      if (sourceTours.length === 0) {
        return reply.send({ copiedTours: [] });
      }

      // Load staff names
      const staffIds = [...new Set(sourceTours.map((t) => t.staffId))];
      const staffRows = await db
        .select({ id: staff.id, firstName: staff.firstName, lastName: staff.lastName })
        .from(staff)
        .where(inArray(staff.id, staffIds));
      const staffMap = Object.fromEntries(
        staffRows.map((s) => [s.id, `${s.firstName} ${s.lastName}`])
      );

      // Load visits for source tours
      const sourceTourIds = sourceTours.map((t) => t.id);
      const sourceVisits = await db
        .select({
          id: visits.id,
          tourId: visits.tourId,
          patientId: visits.patientId,
          staffId: visits.staffId,
          scheduledAt: visits.scheduledAt,
          sortOrder: visits.sortOrder,
        })
        .from(visits)
        .where(and(eq(visits.tenantId, tenantId), inArray(visits.tourId, sourceTourIds)));

      // Check patient activity
      const patientIds = [...new Set(sourceVisits.map((v) => v.patientId))];
      const patientsData = await db
        .select({
          id: patients.id,
          firstName: patients.firstName,
          lastName: patients.lastName,
          status: patients.status,
        })
        .from(patients)
        .where(and(eq(patients.tenantId, tenantId), inArray(patients.id, patientIds)));
      const patientMap = Object.fromEntries(
        patientsData.map((p) => [p.id, { name: `${p.firstName} ${p.lastName}`, status: p.status }])
      );

      // Group visits by tour
      const visitsByTour: Record<string, typeof sourceVisits> = {};
      for (const v of sourceVisits) {
        if (!visitsByTour[v.tourId]) visitsByTour[v.tourId] = [];
        visitsByTour[v.tourId].push(v);
      }

      const copiedTours: CopiedTourResult[] = [];

      for (const srcTour of sourceTours) {
        const tourVisits = visitsByTour[srcTour.id] ?? [];

        const invalidVisits: InvalidVisit[] = tourVisits
          .filter((v) => {
            const p = patientMap[v.patientId];
            return !p || p.status !== "active";
          })
          .map((v) => ({
            visitId: v.id,
            patientName: patientMap[v.patientId]?.name ?? "Unbekannt",
            reason: "patient_inactive" as const,
          }));

        // Create new draft tour for target date
        const [newTour] = await db
          .insert(tours)
          .values({
            tenantId,
            staffId: srcTour.staffId,
            date: targetDate,
            status: "draft",
            vehicleId: srcTour.vehicleId ?? null,
            notes: `Kopiert von ${sourceDate}`,
          } as any)
          .returning();

        // Copy valid visits with adjusted date
        const invalidIds = new Set(invalidVisits.map((iv) => iv.visitId));
        const validVisits = tourVisits.filter((v) => !invalidIds.has(v.id));

        if (validVisits.length > 0) {
          await db.insert(visits).values(
            validVisits.map((v) => {
              const src = new Date(v.scheduledAt);
              const scheduledAt = new Date(
                `${targetDate}T${String(src.getUTCHours()).padStart(2, "0")}:${String(src.getUTCMinutes()).padStart(2, "0")}:00Z`
              );
              return {
                tenantId,
                tourId: newTour.id,
                patientId: v.patientId,
                staffId: v.staffId,
                scheduledAt,
                sortOrder: v.sortOrder ?? 0,
                status: "scheduled" as const,
                createdAt: new Date(),
                updatedAt: new Date(),
              } as any;
            })
          );
        }

        copiedTours.push({
          tourId: newTour.id,
          nurseName: staffMap[srcTour.staffId] ?? "Unbekannt",
          totalVisits: tourVisits.length,
          invalidVisits,
        });
      }

      return reply.send({ copiedTours });
    }
  );
}
