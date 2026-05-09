// @ts-nocheck
import { db } from "@aivio/db";
import { availability, eq, and, gte, lte } from "@aivio/db";
import type { Availability, NewAvailability } from "@aivio/db";

type ListFilters = { staffId?: string; dateFrom?: string; dateTo?: string };
type CreateInput = Omit<NewAvailability, "id" | "tenantId" | "createdAt" | "updatedAt">;
type UpdateInput = Partial<
  Pick<NewAvailability, "availabilityType" | "startTime" | "endTime" | "note">
>;

export class AvailabilityService {
  constructor(private tenantId: string) {}

  async list(filters: ListFilters = {}): Promise<Availability[]> {
    const conditions = [eq(availability.tenantId, this.tenantId)];
    if (filters.staffId) conditions.push(eq(availability.staffId, filters.staffId));
    if (filters.dateFrom) conditions.push(gte(availability.availabilityDate, filters.dateFrom));
    if (filters.dateTo) conditions.push(lte(availability.availabilityDate, filters.dateTo));
    return db
      .select()
      .from(availability)
      .where(and(...conditions))
      .orderBy(availability.availabilityDate);
  }

  async getById(id: string): Promise<Availability | null> {
    const [avail] = await db
      .select()
      .from(availability)
      .where(and(eq(availability.id, id), eq(availability.tenantId, this.tenantId)));
    return avail ?? null;
  }

  async create(input: CreateInput): Promise<Availability> {
    const [avail] = await db
      .insert(availability)
      .values({ ...input, tenantId: this.tenantId })
      .returning();
    return avail!;
  }

  async update(id: string, data: UpdateInput): Promise<Availability | null> {
    const [updated] = await db
      .update(availability)
<<<<<<< HEAD
      .set({ ...data, updatedAt: new Date() } as any)
=======
      .set({ ...data, updatedAt: new Date() })
>>>>>>> develop
      .where(and(eq(availability.id, id), eq(availability.tenantId, this.tenantId)))
      .returning();
    return updated ?? null;
  }

<<<<<<< HEAD
  async delete(id: string): Promise<Availability | null> {
    const [deleted] = await db
      .delete(availability)
      .where(and(eq(availability.id, id), eq(availability.tenantId, this.tenantId)))
      .returning();
    return deleted ?? null;
=======
  async delete(id: string): Promise<void> {
    await db
      .delete(availability)
      .where(and(eq(availability.id, id), eq(availability.tenantId, this.tenantId)));
>>>>>>> develop
  }
}
