import {
  type GkvDirectory,
  type TenantId,
  createTenantDb,
  gkvDirectory,
  kostentraeger,
} from "@orai/db";
import { and, desc, eq, sql } from "@orai/db";
import type { KostentraegerCreate, KostentraegerUpdate } from "../../../schemas/stammdaten.js";

export class KostentraegerService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async create(data: KostentraegerCreate) {
    const db = await createTenantDb(this.tenantId);

    const result = await db
      .insert(kostentraeger)
      .values({
        tenantId: this.tenantId,
        name: data.name,
        ikNummer: data.ikNummer,
        type: data.type,
        address: data.address as any,
        contact: data.contact as any,
        active: true,
      } as any)
      .returning();

    return result[0];
  }

  async findById(id: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.kostentraeger.findFirst({
      where: and(eq(kostentraeger.id, id), eq(kostentraeger.tenantId, this.tenantId)),
    });
  }

  async findByIkNummer(ikNummer: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.kostentraeger.findFirst({
      where: and(eq(kostentraeger.ikNummer, ikNummer), eq(kostentraeger.tenantId, this.tenantId)),
    });
  }

  async list(
    page: number = 1,
    limit: number = 50,
    filters?: {
      search?: string;
      type?: string;
      active?: boolean;
    }
  ) {
    const db = await createTenantDb(this.tenantId);
    const offset = (page - 1) * limit;

    const whereConditions: any[] = [eq(kostentraeger.tenantId, this.tenantId)];

    if (filters?.type) {
      whereConditions.push(eq(kostentraeger.type, filters.type as any));
    }

    if (filters?.active !== undefined) {
      whereConditions.push(eq(kostentraeger.active, filters.active));
    }

    if (filters?.search) {
      const searchTerm = `%${filters.search}%`;
      whereConditions.push(
        sql`(${kostentraeger.name} ILIKE ${searchTerm} OR ${kostentraeger.ikNummer} ILIKE ${searchTerm})`
      );
    }

    const [data, countResult] = await Promise.all([
      db
        .select()
        .from(kostentraeger)
        .where(and(...whereConditions))
        .orderBy(desc(kostentraeger.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`COUNT(*)` })
        .from(kostentraeger)
        .where(and(...whereConditions)),
    ]);

    return {
      data,
      total: Number(countResult[0]?.count ?? 0),
    };
  }

  async update(id: string, data: KostentraegerUpdate) {
    const db = await createTenantDb(this.tenantId);

    const updateData: any = {
      updatedAt: new Date(),
    };

    if (data.name) updateData.name = data.name;
    if (data.ikNummer !== undefined) updateData.ikNummer = data.ikNummer;
    if (data.type) updateData.type = data.type;
    if (data.address !== undefined) updateData.address = data.address;
    if (data.contact !== undefined) updateData.contact = data.contact;

    const result = await db
      .update(kostentraeger)
      .set(updateData)
      .where(and(eq(kostentraeger.id, id), eq(kostentraeger.tenantId, this.tenantId)))
      .returning();

    return result[0];
  }

  async updateActive(id: string, active: boolean) {
    const db = await createTenantDb(this.tenantId);

    const result = await db
      .update(kostentraeger)
      .set({ active, updatedAt: new Date() } as any)
      .where(and(eq(kostentraeger.id, id), eq(kostentraeger.tenantId, this.tenantId)))
      .returning();

    return result[0];
  }

  async upsertFromGkv(gkvDirectoryId: string) {
    const db = await createTenantDb(this.tenantId);

    // Explicit column selection to avoid issues with migration mismatches
    const gkvEntry = await db
      .select({
        id: gkvDirectory.id,
        name: gkvDirectory.name,
        ikNummer: gkvDirectory.ikNummer,
        type: gkvDirectory.type,
      })
      .from(gkvDirectory)
      .where(eq(gkvDirectory.id, gkvDirectoryId))
      .limit(1);

    if (!gkvEntry || gkvEntry.length === 0) {
      throw new Error("GKV directory entry not found");
    }

    const gkv = gkvEntry[0];

    const existing = await db
      .select()
      .from(kostentraeger)
      .where(
        and(
          eq(kostentraeger.tenantId, this.tenantId),
          eq(kostentraeger.ikNummer, gkv.ikNummer || "")
        )
      )
      .limit(1);

    if (existing && existing.length > 0) {
      return existing[0];
    }

    const [created] = await db
      .insert(kostentraeger)
      .values({
        tenantId: this.tenantId,
        name: gkv.name,
        ikNummer: gkv.ikNummer,
        type: "pflegekasse",
        active: true,
      } as any)
      .returning();

    return created;
  }
}
