import { createTenantDb, asTenantId } from "@aivio/db";
import { tours, Tour, NewTour, visits, Visit } from "@aivio/db";
import { eq, and, asc } from "@aivio/db";
import { isNull } from "drizzle-orm";

export class ToursService {
  async createTour(
    tenantId: string,
    data: Omit<NewTour, "tenantId">
  ): Promise<Tour> {
    const db = await createTenantDb(asTenantId(tenantId));
    const [tour] = await db
      .insert(tours)
      .values({ ...data, tenantId })
      .returning();
    return tour;
  }

  async getTour(
    tenantId: string,
    tourId: string
  ): Promise<{ tour: Tour; visits: Visit[] } | undefined> {
    const db = await createTenantDb(asTenantId(tenantId));
    const [tour] = await db
      .select()
      .from(tours)
      .where(
        and(
          eq(tours.id, tourId),
          eq(tours.tenantId, tenantId),
          isNull(tours.deletedAt)
        )
      );
    if (!tour) return undefined;

    const tourVisits = await db
      .select()
      .from(visits)
      .where(
        and(eq(visits.tourId, tourId), eq(visits.tenantId, tenantId))
      )
      .orderBy(asc(visits.sortOrder), asc(visits.scheduledAt));

    return { tour, visits: tourVisits };
  }

  async listTours(
    tenantId: string,
    filters?: {
      date?: string;
      staffId?: string;
      status?: Tour["status"];
      limit?: number;
      offset?: number;
    }
  ): Promise<Tour[]> {
    const db = await createTenantDb(asTenantId(tenantId));
    const conditions = [
      eq(tours.tenantId, tenantId),
      isNull(tours.deletedAt),
    ];

    if (filters?.date) {
      conditions.push(eq(tours.date, filters.date));
    }
    if (filters?.staffId) {
      conditions.push(eq(tours.staffId, filters.staffId));
    }
    if (filters?.status) {
      conditions.push(eq(tours.status, filters.status));
    }

    return db
      .select()
      .from(tours)
      .where(and(...conditions))
      .orderBy(asc(tours.date), asc(tours.createdAt))
      .limit(filters?.limit ?? 100)
      .offset(filters?.offset ?? 0);
  }

  async getTodayTour(
    tenantId: string,
    staffId?: string
  ): Promise<{ tour: Tour; visits: Visit[] } | undefined> {
    const db = await createTenantDb(asTenantId(tenantId));
    const today = new Date().toISOString().split("T")[0];
    const conditions = [
      eq(tours.tenantId, tenantId),
      eq(tours.date, today),
      isNull(tours.deletedAt),
    ];
    if (staffId) {
      conditions.push(eq(tours.staffId, staffId));
    }

    const [tour] = await db
      .select()
      .from(tours)
      .where(and(...conditions))
      .orderBy(asc(tours.createdAt))
      .limit(1);

    if (!tour) return undefined;

    const tourVisits = await db
      .select()
      .from(visits)
      .where(
        and(eq(visits.tourId, tour.id), eq(visits.tenantId, tenantId))
      )
      .orderBy(asc(visits.sortOrder), asc(visits.scheduledAt));

    return { tour, visits: tourVisits };
  }

  async updateTour(
    tenantId: string,
    tourId: string,
    data: Partial<Pick<Tour, "date" | "staffId" | "status" | "notes">>
  ): Promise<Tour> {
    const db = await createTenantDb(asTenantId(tenantId));
    const [tour] = await db
      .update(tours)
      .set({ ...data, updatedAt: new Date() })
      .where(
        and(
          eq(tours.id, tourId),
          eq(tours.tenantId, tenantId),
          isNull(tours.deletedAt)
        )
      )
      .returning();

    if (!tour) {
      throw new Error(`Tour ${tourId} not found`);
    }
    return tour;
  }

  async deleteTour(tenantId: string, tourId: string): Promise<Tour> {
    const db = await createTenantDb(asTenantId(tenantId));
    const [tour] = await db
      .update(tours)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(
        and(
          eq(tours.id, tourId),
          eq(tours.tenantId, tenantId),
          isNull(tours.deletedAt)
        )
      )
      .returning();

    if (!tour) {
      throw new Error(`Tour ${tourId} not found`);
    }
    return tour;
  }
}

export const toursService = new ToursService();
