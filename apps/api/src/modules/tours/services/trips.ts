import { createTenantDb, asTenantId, trips, type Trip, type NewTrip, tours } from "@aivio/db";
import { eq, and, gte, lte, isNull } from "@aivio/db";

interface ListTripsFilters {
  fahrerId?: string;
  fahrzeugId?: string;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
  offset?: number;
}

export class TripsService {
  async createTrip(tenantId: string, data: Omit<NewTrip, "tenantId">): Promise<Trip> {
    const db = await createTenantDb(asTenantId(tenantId));
    const [trip] = await db
      .insert(trips)
      .values({ ...data, tenantId })
      .returning();
    return trip;
  }

  async getTrip(tenantId: string, tripId: string): Promise<Trip | undefined> {
    const db = await createTenantDb(asTenantId(tenantId));
    const [trip] = await db
      .select()
      .from(trips)
      .where(and(eq(trips.id, tripId), eq(trips.tenantId, tenantId)));
    return trip;
  }

  async listTrips(tenantId: string, filters?: ListTripsFilters): Promise<Trip[]> {
    const db = await createTenantDb(asTenantId(tenantId));
    const conditions = [eq(trips.tenantId, tenantId)];

    if (filters?.fahrzeugId) {
      conditions.push(eq(trips.fahrzeugId, filters.fahrzeugId));
    }
    if (filters?.fahrerId) {
      conditions.push(eq(trips.fahrerId, filters.fahrerId));
    }
    if (filters?.dateFrom) {
      conditions.push(gte(trips.datum, filters.dateFrom));
    }
    if (filters?.dateTo) {
      conditions.push(lte(trips.datum, filters.dateTo));
    }

    return db
      .select()
      .from(trips)
      .where(and(...conditions))
      .orderBy(trips.datum)
      .limit(filters?.limit ?? 100)
      .offset(filters?.offset ?? 0);
  }

  async updateTrip(tenantId: string, tripId: string, data: Partial<NewTrip>): Promise<Trip> {
    const db = await createTenantDb(asTenantId(tenantId));
    const [trip] = await db
      .update(trips)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(trips.id, tripId), eq(trips.tenantId, tenantId)))
      .returning();

    if (!trip) {
      throw new Error(`Trip ${tripId} not found`);
    }
    return trip;
  }

  async deleteTrip(tenantId: string, tripId: string): Promise<Trip> {
    const db = await createTenantDb(asTenantId(tenantId));
    const [trip] = await db
      .delete(trips)
      .where(and(eq(trips.id, tripId), eq(trips.tenantId, tenantId)))
      .returning();

    if (!trip) {
      throw new Error(`Trip ${tripId} not found`);
    }
    return trip;
  }

  async getTripsForExport(
    tenantId: string,
    filters: {
      fahrzeugId?: string;
      fahrerId?: string;
      dateFrom?: string;
      dateTo?: string;
    }
  ): Promise<Trip[]> {
    return this.listTrips(tenantId, filters);
  }

  async getTourDetails(tourId: string): Promise<{ date: string; staffId: string } | undefined> {
    const db = await createTenantDb(asTenantId("dummy"));
    const [tour] = await db
      .select({ date: tours.date, staffId: tours.staffId })
      .from(tours)
      .where(eq(tours.id, tourId));

    if (!tour) return undefined;

    return {
      date: tour.date,
      staffId: tour.staffId,
    };
  }
}

export const tripsService = new TripsService();
