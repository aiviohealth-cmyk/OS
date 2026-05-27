import {
  db,
  leistungskomplexe,
  privatleistungen,
  tenantLeistungskomplexOverrides,
  unverplanteLeistungen,
} from "@aivio/db";
import { and, asc, eq } from "@aivio/db";

export type CreateUnverplanteLeistungInput = {
  leistungsplanungId: string;
  leistungskomplexId?: string;
  privatleistungId?: string;
  sourceType: "catalog" | "hkp_verordnung" | "manual" | "privat";
  sourceId?: string;
  description: string;
  unitType?: string;
  basePriceCents?: number;
  timeMinutes?: number;
  sgbType?: string;
  budgetArt?: string;
};

export class UnverplanteLeistungenService {
  constructor(private readonly tenantId: string) {}

  private async getEffectiveTimeMinutes(lkId: string): Promise<number> {
    const [override] = await db
      .select()
      .from(tenantLeistungskomplexOverrides)
      .where(
        and(
          eq(tenantLeistungskomplexOverrides.tenantId, this.tenantId),
          eq(tenantLeistungskomplexOverrides.lkId, lkId)
        )
      );

    if (override?.customTimeMinutes !== null && override?.customTimeMinutes !== undefined) {
      return override.customTimeMinutes;
    }

    const [lk] = await db
      .select()
      .from(leistungskomplexe)
      .where(eq(leistungskomplexe.id, lkId))
      .limit(1);

    return lk?.timeMinutes ?? 0;
  }

  async list(leistungsplanungId: string) {
    return db
      .select()
      .from(unverplanteLeistungen)
      .where(
        and(
          eq(unverplanteLeistungen.tenantId, this.tenantId),
          eq(unverplanteLeistungen.leistungsplanungId, leistungsplanungId)
        )
      )
      .orderBy(asc(unverplanteLeistungen.sortOrder), asc(unverplanteLeistungen.createdAt));
  }

  async addFromCatalog(input: CreateUnverplanteLeistungInput) {
    let description = input.description;
    let basePriceCents = input.basePriceCents ?? 0;
    let timeMinutes = input.timeMinutes;
    let sgbType = input.sgbType;

    if (input.leistungskomplexId) {
      const [lk] = await db
        .select()
        .from(leistungskomplexe)
        .where(eq(leistungskomplexe.id, input.leistungskomplexId))
        .limit(1);
      if (!lk) throw new Error(`Leistungskomplex ${input.leistungskomplexId} not found`);
      description = `${lk.lkNumber} — ${lk.name}`;
      basePriceCents = lk.basePriceCents;
      timeMinutes = lk.timeMinutes;
      sgbType = lk.sgbType;
    } else if (input.privatleistungId) {
      const [pl] = await db
        .select()
        .from(privatleistungen)
        .where(eq(privatleistungen.id, input.privatleistungId))
        .limit(1);
      if (!pl) throw new Error(`Privatleistung ${input.privatleistungId} not found`);
      description = pl.name;
      basePriceCents = pl.basePriceCents;
      timeMinutes = pl.timeMinutes ?? undefined;
      sgbType = "privat";
    }

    const [row] = await db
      .insert(unverplanteLeistungen)
      .values({
        tenantId: this.tenantId,
        leistungsplanungId: input.leistungsplanungId,
        leistungskomplexId: input.leistungskomplexId,
        privatleistungId: input.privatleistungId,
        sourceType: input.sourceType,
        sourceId: input.sourceId,
        description,
        unitType: input.unitType ?? "einsatz",
        basePriceCents,
        timeMinutes,
        sgbType,
        budgetArt: input.budgetArt ?? this.#inferBudgetArt(sgbType),
        sortOrder: 0,
      })
      .returning();
    return row;
  }

  async remove(id: string) {
    const [deleted] = await db
      .delete(unverplanteLeistungen)
      .where(
        and(eq(unverplanteLeistungen.id, id), eq(unverplanteLeistungen.tenantId, this.tenantId))
      )
      .returning();
    if (!deleted) throw new Error("Not found");
    return deleted;
  }

  async reorder(id: string, sortOrder: number) {
    const [updated] = await db
      .update(unverplanteLeistungen)
      .set({ sortOrder, updatedAt: new Date() })
      .where(
        and(eq(unverplanteLeistungen.id, id), eq(unverplanteLeistungen.tenantId, this.tenantId))
      )
      .returning();
    if (!updated) throw new Error("Not found");
    return updated;
  }

  #inferBudgetArt(sgbType?: string | null): string {
    if (!sgbType) return "sachleistung";
    if (sgbType === "V") return "behandlungspflege";
    if (sgbType === "privat") return "privat";
    return "sachleistung";
  }
}
