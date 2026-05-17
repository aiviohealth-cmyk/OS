import { z } from "zod";
import { tripsService } from "../services/trips.js";

const createTripSchema = z.object({
  fahrzeugId: z.string().optional(),
  fahrerId: z.string().min(1),
  datum: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"),
  kmStart: z.number().int().min(0),
  kmEnd: z.number().int().min(0),
  startOrt: z.string().min(1),
  zielOrt: z.string().min(1),
  reisezweck: z.string().min(1),
  tourId: z.string().optional(),
});

const updateTripSchema = z.object({
  fahrzeugId: z.string().optional(),
  fahrerId: z.string().min(1).optional(),
  datum: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  kmStart: z.number().int().min(0).optional(),
  kmEnd: z.number().int().min(0).optional(),
  startOrt: z.string().min(1).optional(),
  zielOrt: z.string().min(1).optional(),
  reisezweck: z.string().min(1).optional(),
  tourId: z.string().optional(),
});

const exportTripsSchema = z.object({
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  fahrzeugId: z.string().optional(),
  fahrerId: z.string().optional(),
});

export async function tripsRoutes(fastify: any) {
  fastify.get(
    "/v1/trips",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "List trips with optional filters",
        tags: ["Trips"],
        querystring: {
          type: "object",
          properties: {
            fahrerId: { type: "string" },
            fahrzeugId: { type: "string" },
            dateFrom: { type: "string", description: "YYYY-MM-DD" },
            dateTo: { type: "string", description: "YYYY-MM-DD" },
            limit: { type: "integer", minimum: 1, maximum: 1000, default: 100 },
            offset: { type: "integer", minimum: 0, default: 0 },
          },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const result = await tripsService.listTrips(tenantId, {
        fahrerId: request.query.fahrerId,
        fahrzeugId: request.query.fahrzeugId,
        dateFrom: request.query.dateFrom,
        dateTo: request.query.dateTo,
        limit: request.query.limit ?? 100,
        offset: request.query.offset ?? 0,
      });

      return reply.send(result);
    }
  );

  fastify.get(
    "/v1/trips/export",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Export trips as CSV",
        tags: ["Trips"],
        querystring: {
          type: "object",
          properties: {
            fahrerId: { type: "string" },
            fahrzeugId: { type: "string" },
            dateFrom: { type: "string", description: "YYYY-MM-DD" },
            dateTo: { type: "string", description: "YYYY-MM-DD" },
          },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const data = exportTripsSchema.parse(request.query);
        const trips = await tripsService.getTripsForExport(tenantId, {
          fahrerId: data.fahrerId,
          fahrzeugId: data.fahrzeugId,
          dateFrom: data.dateFrom,
          dateTo: data.dateTo,
        });

        const csvRows = [
          "id,fahrzeug_id,fahrer_id,datum,km_start,km_end,start_ort,ziel_ort,reisezweck,tour_id,km_gesamt",
        ];

        let totalKm = 0;

        for (const trip of trips) {
          const kmGesamt = (trip.kmEnd ?? 0) - (trip.kmStart ?? 0);
          totalKm += kmGesamt;
          csvRows.push(
            `${trip.id},${trip.fahrzeugId || ""},${trip.fahrerId},${trip.datum},${trip.kmStart},${trip.kmEnd},${trip.startOrt},${trip.zielOrt},${trip.reisezweck},${trip.tourId || ""},${kmGesamt}`
          );
        }

        csvRows.push(`,,,,,,Gesamtsumme,,,"${totalKm}"`);

        const csvContent = csvRows.join("\n");

        reply.header("Content-Type", "text/csv");
        reply.header(
          "Content-Disposition",
          `attachment; filename="fahrtenbuch_${data.dateFrom || "start"}_${data.dateTo || "end"}.csv"`
        );

        return reply.send(csvContent);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  fastify.get(
    "/v1/trips/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Get trip detail",
        tags: ["Trips"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const result = await tripsService.getTrip(tenantId, request.params.id);
      if (!result) {
        return reply.status(404).send({ error: "Trip not found" });
      }

      return reply.send(result);
    }
  );

  fastify.post(
    "/v1/trips",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Create a new trip",
        tags: ["Trips"],
        body: {
          type: "object",
          required: ["fahrerId", "datum", "kmStart", "kmEnd", "startOrt", "zielOrt", "reisezweck"],
          properties: {
            fahrzeugId: { type: "string" },
            fahrerId: { type: "string" },
            datum: { type: "string", description: "YYYY-MM-DD" },
            kmStart: { type: "integer" },
            kmEnd: { type: "integer" },
            startOrt: { type: "string" },
            zielOrt: { type: "string" },
            reisezweck: { type: "string" },
            tourId: { type: "string" },
          },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const data = createTripSchema.parse(request.body);

        let finalData = data;
        if (data.tourId) {
          const tourDetails = await tripsService.getTourDetails(data.tourId);
          if (tourDetails) {
            finalData = {
              ...data,
              datum: tourDetails.date,
              fahrerId: tourDetails.staffId,
            };
          }
        }

        const trip = await tripsService.createTrip(tenantId, finalData as any);
        return reply.status(201).send(trip);
      } catch (error) {
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  fastify.patch(
    "/v1/trips/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Update a trip",
        tags: ["Trips"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
        body: {
          type: "object",
          properties: {
            fahrzeugId: { type: "string" },
            fahrerId: { type: "string" },
            datum: { type: "string" },
            kmStart: { type: "integer" },
            kmEnd: { type: "integer" },
            startOrt: { type: "string" },
            zielOrt: { type: "string" },
            reisezweck: { type: "string" },
            tourId: { type: "string" },
          },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        const data = updateTripSchema.parse(request.body);
        const trip = await tripsService.updateTrip(tenantId, request.params.id, data);
        return reply.send(trip);
      } catch (error) {
        if ((error as Error).message.includes("not found")) {
          return reply.status(404).send({ error: "Trip not found" });
        }
        return reply.status(400).send({ error: String(error) });
      }
    }
  );

  fastify.delete(
    "/v1/trips/:id",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Delete a trip",
        tags: ["Trips"],
        params: {
          type: "object",
          properties: { id: { type: "string" } },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      try {
        await tripsService.deleteTrip(tenantId, request.params.id);
        return reply.status(204).send();
      } catch (error) {
        if ((error as Error).message.includes("not found")) {
          return reply.status(404).send({ error: "Trip not found" });
        }
        return reply.status(400).send({ error: String(error) });
      }
    }
  );
}
