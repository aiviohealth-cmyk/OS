import { db } from "@aivio/db";
import {
  einsaetze,
  einsatzLeistungen,
  leistungsplanungen,
  unverplanteLeistungen,
  type Einsatz,
  type EinsatzLeistung,
  type NewEinsatz,
  type NewEinsatzLeistung,
} from "@aivio/db";
import { eq, and, asc, inArray, sql } from "@aivio/db";

export type EinsatzWithLeistungen = Einsatz & {
  leistungen: any[];
};

export type CreateEinsatzInput = {
  leistungsplanungId: string;
  einsatz: {
    name: string;
    zeitfensterVon: string;
    zeitfensterBis: string;
    sortOrder: number;
  };
  leistungen: {
    unverplanteLeistungId: string;
    wochentage: number[];
    sortOrder: number;
  }[];
};

export type UpdateEinsatzInput = {
  name?: string;
  zeitfensterVon?: string;
  zeitfensterBis?: string;
  sortOrder?: number;
  leistungen?: {
    unverplanteLeistungId: string;
    wochentage: number[];
    sortOrder: number;
  }[];
};

export class EinsaetzeService {
  constructor(private tenantId: string) {}

  async getByPlanungId(planungId: string): Promise<EinsatzWithLeistungen[]> {
    const results = await db
      .select()
      .from(einsaetze)
      .where(
        and(eq(einsaetze.tenantId, this.tenantId), eq(einsaetze.leistungsplanungId, planungId))
      )
      .orderBy(asc(einsaetze.sortOrder));

    const withLeistungen = await Promise.all(
      results.map(async (einsatz) => {
        const leistungen = await db
          .select({
            einsatzLeistung: einsatzLeistungen,
            unverplanteLeistung: unverplanteLeistungen,
          })
          .from(einsatzLeistungen)
          .innerJoin(
            unverplanteLeistungen,
            eq(unverplanteLeistungen.id, einsatzLeistungen.unverplanteLeistungId)
          )
          .where(eq(einsatzLeistungen.einsatzId, einsatz.id));
        return { ...einsatz, leistungen };
      })
    );

    return withLeistungen;
  }

  async getById(id: string): Promise<EinsatzWithLeistungen | null> {
    const [einsatz] = await db
      .select()
      .from(einsaetze)
      .where(and(eq(einsaetze.id, id), eq(einsaetze.tenantId, this.tenantId)));

    if (!einsatz) return null;

    const leistungen = await db
      .select({
        einsatzLeistung: einsatzLeistungen,
        unverplanteLeistung: unverplanteLeistungen,
      })
      .from(einsatzLeistungen)
      .innerJoin(
        unverplanteLeistungen,
        eq(unverplanteLeistungen.id, einsatzLeistungen.unverplanteLeistungId)
      )
      .where(eq(einsatzLeistungen.einsatzId, id));

    return { ...einsatz, leistungen };
  }

  async create(input: CreateEinsatzInput): Promise<EinsatzWithLeistungen> {
    const [planung] = await db
      .select()
      .from(leistungsplanungen)
      .where(
        and(
          eq(leistungsplanungen.id, input.leistungsplanungId),
          eq(leistungsplanungen.tenantId, this.tenantId)
        )
      );

    if (!planung) {
      throw new Error("Leistungsplanung nicht gefunden");
    }

    const [einsatz] = await db
      .insert(einsaetze)
      .values({
        tenantId: this.tenantId,
        leistungsplanungId: input.leistungsplanungId,
        name: input.einsatz.name,
        zeitfensterVon: input.einsatz.zeitfensterVon,
        zeitfensterBis: input.einsatz.zeitfensterBis,
        sortOrder: input.einsatz.sortOrder,
      })
      .returning();

    const leistungen = input.leistungen.length
      ? await db
          .insert(einsatzLeistungen)
          .values(
            input.leistungen.map((l) => ({
              tenantId: this.tenantId,
              einsatzId: einsatz.id,
              unverplanteLeistungId: l.unverplanteLeistungId,
              wochentage: l.wochentage,
              sortOrder: l.sortOrder,
            }))
          )
          .returning()
      : [];

    return { ...einsatz, leistungen };
  }

  async update(id: string, input: UpdateEinsatzInput): Promise<EinsatzWithLeistungen | null> {
    const existing = await this.getById(id);
    if (!existing) return null;

    const updateData: Partial<NewEinsatz> = {};
    if (input.name !== undefined) updateData.name = input.name;
    if (input.zeitfensterVon !== undefined) updateData.zeitfensterVon = input.zeitfensterVon;
    if (input.zeitfensterBis !== undefined) updateData.zeitfensterBis = input.zeitfensterBis;
    if (input.sortOrder !== undefined) updateData.sortOrder = input.sortOrder;

    if (Object.keys(updateData).length > 0) {
      await db
        .update(einsaetze)
        .set({ ...updateData, updatedAt: new Date() })
        .where(and(eq(einsaetze.id, id), eq(einsaetze.tenantId, this.tenantId)));
    }

    if (input.leistungen !== undefined) {
      // Replace all leistungen
      await db.delete(einsatzLeistungen).where(eq(einsatzLeistungen.einsatzId, id));

      if (input.leistungen.length > 0) {
        await db.insert(einsatzLeistungen).values(
          input.leistungen.map((l) => ({
            tenantId: this.tenantId,
            einsatzId: id,
            unverplanteLeistungId: l.unverplanteLeistungId,
            wochentage: l.wochentage,
            sortOrder: l.sortOrder,
          }))
        );
      }
    }

    return this.getById(id);
  }

  async delete(id: string): Promise<void> {
    const existing = await this.getById(id);
    if (!existing) return;

    await db
      .delete(einsaetze)
      .where(and(eq(einsaetze.id, id), eq(einsaetze.tenantId, this.tenantId)));
  }
}
