import { createTenantDb, type TenantId } from "@aivio/db";
import { eq, and, desc, sql, inArray } from "@aivio/db";
import { evoVerordnungen, type EvoVerordnung } from "@aivio/db";
import type { EvoVerordnungstyp } from "../evo/fhir-parser.js";

export interface EvoListFilter {
  status?: string | string[];
  patientId?: string;
  verordnungstyp?: EvoVerordnungstyp;
  page?: number;
  limit?: number;
}

export class EvoService {
  constructor(private readonly tenantId: TenantId) {}

  async list(filter: EvoListFilter = {}): Promise<{
    data: EvoVerordnung[];
    total: number;
  }> {
    const db = await createTenantDb(this.tenantId);
    const page = Math.max(1, filter.page ?? 1);
    const limit = Math.min(100, filter.limit ?? 50);
    const offset = (page - 1) * limit;

    const conditions: ReturnType<typeof eq>[] = [
      eq(evoVerordnungen.tenantId, this.tenantId),
    ];

    if (filter.patientId) {
      conditions.push(eq(evoVerordnungen.patientId, filter.patientId) as any);
    }
    if (filter.verordnungstyp) {
      conditions.push(eq(evoVerordnungen.verordnungstyp, filter.verordnungstyp) as any);
    }
    if (filter.status) {
      const statuses = Array.isArray(filter.status)
        ? filter.status
        : [filter.status];
      if (statuses.length === 1) {
        conditions.push(
          eq(evoVerordnungen.status, statuses[0] as EvoVerordnung["status"]) as any
        );
      } else {
        conditions.push(
          inArray(
            evoVerordnungen.status,
            statuses as EvoVerordnung["status"][]
          ) as any
        );
      }
    }

    const where = and(...conditions);

    const [data, countResult] = await Promise.all([
      db
        .select()
        .from(evoVerordnungen)
        .where(where)
        .orderBy(desc(evoVerordnungen.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`COUNT(*)` })
        .from(evoVerordnungen)
        .where(where),
    ]);

    return {
      data,
      total: Number(countResult[0]?.count ?? 0),
    };
  }

  async findById(id: string): Promise<EvoVerordnung | null> {
    const db = await createTenantDb(this.tenantId);
    const rows = await db
      .select()
      .from(evoVerordnungen)
      .where(
        and(
          eq(evoVerordnungen.id, id),
          eq(evoVerordnungen.tenantId, this.tenantId)
        )
      )
      .limit(1);
    return rows[0] ?? null;
  }

  async updateStatus(
    id: string,
    status: EvoVerordnung["status"],
    userId: string,
    notizen?: string
  ): Promise<EvoVerordnung | null> {
    const db = await createTenantDb(this.tenantId);
    const now = new Date();
    const updateData: Record<string, unknown> = {
      status,
      updatedAt: now,
    };

    if (status === "bearbeitet") {
      updateData.bearbeitetVon = userId;
      updateData.bearbeitetAm = now;
    } else if (status === "abgerechnet") {
      updateData.abgerechnetAm = now;
    }

    if (notizen !== undefined) {
      updateData.notizen = notizen;
    }

    const rows = await db
      .update(evoVerordnungen)
      .set(updateData as any)
      .where(
        and(
          eq(evoVerordnungen.id, id),
          eq(evoVerordnungen.tenantId, this.tenantId)
        )
      )
      .returning();

    return rows[0] ?? null;
  }

  async markExpiredBatch(): Promise<number> {
    const db = await createTenantDb(this.tenantId);
    const result = await db
      .update(evoVerordnungen)
      .set({ status: "abgelaufen", updatedAt: new Date() } as any)
      .where(
        and(
          eq(evoVerordnungen.tenantId, this.tenantId),
          eq(evoVerordnungen.status, "eingegangen"),
          sql`${evoVerordnungen.gueltigBis} IS NOT NULL AND ${evoVerordnungen.gueltigBis} < now()`
        )
      )
      .returning({ id: evoVerordnungen.id });
    return result.length;
  }

  async listByPatient(patientId: string): Promise<EvoVerordnung[]> {
    const db = await createTenantDb(this.tenantId);
    return db
      .select()
      .from(evoVerordnungen)
      .where(
        and(
          eq(evoVerordnungen.tenantId, this.tenantId),
          eq(evoVerordnungen.patientId, patientId)
        )
      )
      .orderBy(desc(evoVerordnungen.createdAt));
  }
}
