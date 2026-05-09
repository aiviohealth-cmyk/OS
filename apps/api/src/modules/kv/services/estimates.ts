// @ts-nocheck
import { db } from "@aivio/db";
import {
  estimates,
  estimateItems,
  type Estimate,
  type NewEstimate,
  type EstimateItem,
  type NewEstimateItem,
} from "@aivio/db";
import { eq, and, isNull, desc } from "@aivio/db";

type EstimateWithItems = Estimate & { items: EstimateItem[] };

type ListFilters = {
  patientId?: string;
  status?: string;
  leistungsart?: string;
  limit?: number;
  offset?: number;
};

type CreateInput = {
  patientId: string;
  leistungsart: NewEstimate["leistungsart"];
  validFrom: string;
  validTo: string;
  notes?: string;
  items: Omit<NewEstimateItem, "tenantId" | "estimateId">[];
};

export class EstimatesService {
  constructor(private tenantId: string) {}

  async list(filters: ListFilters = {}): Promise<Estimate[]> {
    // TODO: apply patientId / status / leistungsart filters via Drizzle .where()
    return db
      .select()
      .from(estimates)
      .where(
        and(eq(estimates.tenantId, this.tenantId), isNull(estimates.deletedAt)),
      )
      .orderBy(desc(estimates.createdAt))
      .limit(filters.limit ?? 50)
      .offset(filters.offset ?? 0);
  }

  async getWithItems(id: string): Promise<EstimateWithItems | null> {
    const [estimate] = await db
      .select()
      .from(estimates)
      .where(
        and(
          eq(estimates.id, id),
          eq(estimates.tenantId, this.tenantId),
          isNull(estimates.deletedAt),
        ),
      );

    if (!estimate) return null;

    const items = await db
      .select()
      .from(estimateItems)
      .where(eq(estimateItems.estimateId, id))
      .orderBy(estimateItems.position);

    return { ...estimate, items };
  }

  async create(
    input: CreateInput,
    createdByUserId?: string,
  ): Promise<EstimateWithItems> {
    const estimateNumber = await this.nextEstimateNumber();
    const totalCents = input.items.reduce(
      (sum, item) => sum + item.priceCents * item.unitsPerPeriod,
      0,
    );

    const [estimate] = await db
      .insert(estimates)
      .values({
        tenantId: this.tenantId,
        patientId: input.patientId,
        createdByUserId,
        estimateNumber,
        leistungsart: input.leistungsart,
        validFrom: input.validFrom,
        validTo: input.validTo,
        notes: input.notes,
        totalCents,
        status: "draft",
      })
      .returning();

    const items = await db
      .insert(estimateItems)
      .values(
        input.items.map((item, i) => ({
          ...item,
          tenantId: this.tenantId,
          estimateId: estimate.id,
          position: item.position ?? i,
        })),
      )
      .returning();

    return { ...estimate, items };
  }

  async update(
    id: string,
    data: Partial<Pick<NewEstimate, "validFrom" | "validTo" | "notes">>,
  ): Promise<Estimate | null> {
    const [updated] = await db
      .update(estimates)
      .set({ ...data, updatedAt: new Date() })
      .where(
        and(
          eq(estimates.id, id),
          eq(estimates.tenantId, this.tenantId),
          isNull(estimates.deletedAt),
        ),
      )
      .returning();
    return updated ?? null;
  }

  async transition(
    id: string,
    status: "sent" | "accepted" | "rejected" | "expired",
  ): Promise<Estimate | null> {
    const [updated] = await db
      .update(estimates)
      .set({ status, updatedAt: new Date() })
      .where(
        and(
          eq(estimates.id, id),
          eq(estimates.tenantId, this.tenantId),
          isNull(estimates.deletedAt),
        ),
      )
      .returning();
    return updated ?? null;
  }

  async softDelete(id: string): Promise<void> {
    await db
      .update(estimates)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(estimates.id, id), eq(estimates.tenantId, this.tenantId)));
  }

  private async nextEstimateNumber(): Promise<string> {
    // TODO: implement tenant-scoped sequence (e.g. KV-2026-0001)
    const year = new Date().getFullYear();
    const count = await db.$count(
      estimates,
      eq(estimates.tenantId, this.tenantId),
    );
    return `KV-${year}-${String(count + 1).padStart(4, "0")}`;
  }
}
