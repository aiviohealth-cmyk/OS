// @ts-nocheck
import { db } from "@aivio/db";
import { shifts, eq, and, isNull, gte, lte } from "@aivio/db";
import type { Shift, NewShift } from "@aivio/db";

type ListFilters = {
  staffId?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
  offset?: number;
};

type CreateInput = Omit<NewShift, "id" | "tenantId" | "deletedAt" | "createdAt" | "updatedAt">;
type UpdateInput = Partial<
  Pick<
    NewShift,
    "shiftDate" | "shiftType" | "startTime" | "endTime" | "status" | "notes" | "templateId"
  >
>;

export class ShiftsService {
  constructor(private tenantId: string) {}

  async list(filters: ListFilters = {}): Promise<Shift[]> {
    const conditions = [eq(shifts.tenantId, this.tenantId), isNull(shifts.deletedAt)];
    if (filters.staffId) conditions.push(eq(shifts.staffId, filters.staffId));
    if (filters.status) conditions.push(eq(shifts.status, filters.status as Shift["status"]));
    if (filters.dateFrom) conditions.push(gte(shifts.shiftDate, filters.dateFrom));
    if (filters.dateTo) conditions.push(lte(shifts.shiftDate, filters.dateTo));

    return db
      .select()
      .from(shifts)
      .where(and(...conditions))
      .orderBy(shifts.shiftDate, shifts.startTime)
      .limit(filters.limit ?? 100)
      .offset(filters.offset ?? 0);
  }

  async listByMonth(year: number, month: number): Promise<Shift[]> {
    const dateFrom = `${year}-${String(month).padStart(2, "0")}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const dateTo = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
    return this.list({ dateFrom, dateTo, limit: 1000 });
  }

  async getById(id: string): Promise<Shift | null> {
    const [shift] = await db
      .select()
      .from(shifts)
      .where(and(eq(shifts.id, id), eq(shifts.tenantId, this.tenantId), isNull(shifts.deletedAt)));
    return shift ?? null;
  }

  async create(input: CreateInput): Promise<Shift> {
    const [shift] = await db
      .insert(shifts)
      .values({ ...input, tenantId: this.tenantId })
      .returning();
    return shift!;
  }

  async update(id: string, data: UpdateInput): Promise<Shift | null> {
    const [updated] = await db
      .update(shifts)
<<<<<<< HEAD
      .set({ ...data, updatedAt: new Date() } as any)
=======
      .set({ ...data, updatedAt: new Date() })
>>>>>>> develop
      .where(and(eq(shifts.id, id), eq(shifts.tenantId, this.tenantId), isNull(shifts.deletedAt)))
      .returning();
    return updated ?? null;
  }

<<<<<<< HEAD
  async softDelete(id: string): Promise<boolean> {
    const [updated] = await db
      .update(shifts)
      .set({ deletedAt: new Date(), updatedAt: new Date() } as any)
      .where(and(eq(shifts.id, id), eq(shifts.tenantId, this.tenantId), isNull(shifts.deletedAt)))
      .returning();
    return updated !== undefined;
=======
  async softDelete(id: string): Promise<void> {
    await db
      .update(shifts)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(shifts.id, id), eq(shifts.tenantId, this.tenantId)));
>>>>>>> develop
  }
}
