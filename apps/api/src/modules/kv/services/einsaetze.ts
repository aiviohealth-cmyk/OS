import { db } from "@aivio/db";
import {
  einsaetze,
  einsatzLeistungen,
  leistungsplanungen,
  leistungskomplexe,
  type Einsatz,
  type EinsatzLeistung,
} from "@aivio/db";
import { eq, and, isNull, desc, asc } from "@aivio/db";

export type EinsatzWithLeistungen = Einsatz & {
  leistungen: EinsatzLeistung[];
};

export type CreateEinsatzInput = {
  leistungsplanungId: string;
  einsatz: {
    name: string;
    zeitfensterStart: string;
    zeitfensterEnd: string;
    fixeStartzeit: boolean;
    startTyp: "wunsch" | "pflicht";
    sortOrder: number;
  };
  leistungen: {
    leistungskomplexId: string;
    wochentage: number[];
    intervall: "daily" | "custom";
  }[];
};

export type UpdateEinsatzInput = {
  name?: string;
  zeitfensterStart?: string;
  zeitfensterEnd?: string;
  fixeStartzeit?: boolean;
  startTyp?: "wunsch" | "pflicht";
  sortOrder?: number;
  leistungen?: {
    leistungskomplexId: string;
    wochentage: number[];
    intervall: "daily" | "custom";
  }[];
};

export class EinsaetzeService {
  constructor(private tenantId: string) {}

  async getByPlanungId(planungId: string): Promise<EinsatzWithLeistungen[]> {
    const results = await db
      .select()
      .from(einsaetze)
      .where(
        and(
          eq(einsaetze.tenantId, this.tenantId),
          eq(einsaetze.leistungsplanungId, planungId),
          isNull(einsaetze.deletedAt)
        )
      )
      .orderBy(asc(einsaetze.sortOrder));

    const withLeistungen = await Promise.all(
      results.map(async (einsatz) => {
        const leistungen = await db
          .select()
          .from(einsatzLeistungen)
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
      .where(
        and(
          eq(einsaetze.id, id),
          eq(einsaetze.tenantId, this.tenantId),
          isNull(einsaetze.deletedAt)
        )
      );

    if (!einsatz) return null;

    const leistungen = await db
      .select()
      .from(einsatzLeistungen)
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
        zeitfensterStart: input.einsatz.zeitfensterStart,
        zeitfensterEnd: input.einsatz.zeitfensterEnd,
        fixeStartzeit: input.einsatz.fixeStartzeit,
        startTyp: input.einsatz.startTyp,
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
              leistungskomplexId: l.leistungskomplexId,
              wochentage: JSON.stringify(l.wochentage),
              intervall: l.intervall,
            }))
          )
          .returning()
      : [];

    return { ...einsatz, leistungen };
  }

  async update(id: string, input: UpdateEinsatzInput): Promise<EinsatzWithLeistungen | null> {
    const existing = await this.getById(id);
    if (!existing) return null;

    const updateData: any = {};
    if (input.name !== undefined) updateData.name = input.name;
    if (input.zeitfensterStart !== undefined) updateData.zeitfensterStart = input.zeitfensterStart;
    if (input.zeitfensterEnd !== undefined) updateData.zeitfensterEnd = input.zeitfensterEnd;
    if (input.fixeStartzeit !== undefined) updateData.fixeStartzeit = input.fixeStartzeit;
    if (input.startTyp !== undefined) updateData.startTyp = input.startTyp;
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
            leistungskomplexId: l.leistungskomplexId,
            wochentage: JSON.stringify(l.wochentage),
            intervall: l.intervall,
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
      .update(einsaetze)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(einsaetze.id, id), eq(einsaetze.tenantId, this.tenantId)));
  }
}
