import { db, leistungskomplexe, tenantLeistungskomplexOverrides } from "@aivio/db";
import { eq, and, sql } from "@aivio/db";

export class LeistungskomplexeService {
  // Leistungskomplexe is a non-tenant catalog of NRW billing codes
  // Indexed by Bundesland and SGB type

  async list(
    bundesland: string = "NRW",
    page: number = 1,
    limit: number = 50,
    filters?: {
      sgbType?: string;
      search?: string;
    }
  ) {
    const offset = (page - 1) * limit;

    const whereConditions: any[] = [
      eq(leistungskomplexe.bundesland, bundesland),
      // Only active (future-dated or current) leistungskomplexe
      sql`${leistungskomplexe.validUntil} IS NULL OR ${leistungskomplexe.validUntil} >= CURRENT_DATE`,
    ];

    if (filters?.sgbType) {
      whereConditions.push(eq(leistungskomplexe.sgbType, filters.sgbType as any));
    }

    if (filters?.search) {
      const searchTerm = `%${filters.search}%`;
      whereConditions.push(
        sql`(${leistungskomplexe.lkNumber} ILIKE ${searchTerm} OR ${leistungskomplexe.name} ILIKE ${searchTerm})`
      );
    }

    const [data, countResult] = await Promise.all([
      db
        .select()
        .from(leistungskomplexe)
        .where(and(...whereConditions))
        .orderBy(leistungskomplexe.lkNumber)
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`COUNT(*)` })
        .from(leistungskomplexe)
        .where(and(...whereConditions)),
    ]);

    return {
      data,
      total: Number(countResult[0]?.count ?? 0),
    };
  }

  async findById(id: string) {
    return db.query.leistungskomplexe.findFirst({
      where: eq(leistungskomplexe.id, id),
    });
  }

  async findByLkNumber(lkNumber: string, bundesland: string = "NRW") {
    return db.query.leistungskomplexe.findFirst({
      where: and(
        eq(leistungskomplexe.lkNumber, lkNumber),
        eq(leistungskomplexe.bundesland, bundesland)
      ),
    });
  }

  async getBundeslandCatalog(bundesland: string = "NRW", sgbType?: string) {
    const whereConditions: any[] = [
      eq(leistungskomplexe.bundesland, bundesland),
      sql`${leistungskomplexe.validUntil} IS NULL OR ${leistungskomplexe.validUntil} >= CURRENT_DATE`,
    ];

    if (sgbType) {
      whereConditions.push(eq(leistungskomplexe.sgbType, sgbType as any));
    }

    return db
      .select()
      .from(leistungskomplexe)
      .where(and(...whereConditions))
      .orderBy(leistungskomplexe.lkNumber);
  }

  // Get all supported Bundesländer in the catalog
  async getSupportedBundeslaender() {
    const result = await db
      .selectDistinct({ bundesland: leistungskomplexe.bundesland })
      .from(leistungskomplexe)
      .orderBy(leistungskomplexe.bundesland);

    return result.map((r) => r.bundesland);
  }

  // Get base price (Vergütung) for a Leistungskomplex
  async getPrice(lkId: string): Promise<number | null> {
    const lk = await this.findById(lkId);
    return lk?.basePriceCents ?? null;
  }

  async getEffectiveTimeMinutes(lkId: string, tenantId: string): Promise<number> {
    const [override] = await db
      .select()
      .from(tenantLeistungskomplexOverrides)
      .where(
        and(
          eq(tenantLeistungskomplexOverrides.tenantId, tenantId),
          eq(tenantLeistungskomplexOverrides.lkId, lkId)
        )
      );

    if (override?.customTimeMinutes !== null && override?.customTimeMinutes !== undefined) {
      return override.customTimeMinutes;
    }

    const lk = await this.findById(lkId);
    return lk?.timeMinutes ?? 0;
  }
}
