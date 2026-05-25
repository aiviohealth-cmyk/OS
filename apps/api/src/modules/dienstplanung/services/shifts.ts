import { db, shifts, eq, and, isNull, gte, lte } from "@aivio/db";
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

function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function shiftDurationHours(startTime: string, endTime: string): number {
  const start = timeToMinutes(startTime);
  let end = timeToMinutes(endTime);
  if (end <= start) end += 24 * 60;
  return (end - start) / 60;
}

export class ShiftsService {
  constructor(private tenantId: string) {}

  async getDaySummaries(
    year: number,
    month: number
  ): Promise<
    Array<{
      date: string;
      scheduledHours: number;
      scheduledStaff: number;
      coverage: "green" | "yellow" | "red";
    }>
  > {
    const firstDay = new Date(Date.UTC(year, month - 1, 1));
    const lastDay = new Date(Date.UTC(year, month, 0));
    const dateFrom = firstDay.toISOString().split("T")[0]!;
    const dateTo = lastDay.toISOString().split("T")[0]!;

    const dbShifts = await db
      .select()
      .from(shifts)
      .where(
        and(
          eq(shifts.tenantId, this.tenantId),
          gte(shifts.shiftDate, dateFrom),
          lte(shifts.shiftDate, dateTo),
          isNull(shifts.deletedAt)
        )
      );

    const summaries: Array<{
      date: string;
      scheduledHours: number;
      scheduledStaff: number;
      coverage: "green" | "yellow" | "red";
    }> = [];

    for (let d = new Date(firstDay); d <= lastDay; d.setUTCDate(d.getUTCDate() + 1)) {
      const dateStr = d.toISOString().split("T")[0]!;
      const dayShifts = dbShifts.filter((s) => s.shiftDate === dateStr);
      const scheduledHours = dayShifts.reduce(
        (sum, s) => sum + shiftDurationHours(s.startTime, s.endTime),
        0
      );
      const scheduledStaff = new Set(dayShifts.map((s) => s.staffId)).size;

      let coverage: "green" | "yellow" | "red" = "green";
      if (scheduledHours < 8) coverage = "red";
      else if (scheduledHours < 16) coverage = "yellow";

      summaries.push({
        date: dateStr,
        scheduledHours: Math.round(scheduledHours * 10) / 10,
        scheduledStaff,
        coverage,
      });
    }

    return summaries;
  }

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
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(shifts.id, id), eq(shifts.tenantId, this.tenantId), isNull(shifts.deletedAt)))
      .returning();
    return updated ?? null;
  }

  async softDelete(id: string): Promise<void> {
    await db
      .update(shifts)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(shifts.id, id), eq(shifts.tenantId, this.tenantId)));
  }
}
