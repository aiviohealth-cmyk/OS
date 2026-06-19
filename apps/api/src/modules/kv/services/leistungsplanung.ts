// @ts-nocheck
import { db } from "@aivio/db";
import {
  type Leistungsplanung,
  type LeistungsplanungPosition,
  type NewLeistungsplanungPosition,
  carePlans,
  estimateItems,
  estimates,
  leistungskomplexPreise,
  leistungskomplexe,
  leistungsplanungPositionen,
  leistungsplanungen,
  patients,
} from "@aivio/db";
import { and, asc, desc, eq, isNull } from "@aivio/db";

type LeistungsplanungWithPositionen = Leistungsplanung & {
  positionen: LeistungsplanungPosition[];
};

type ListFilters = {
  patientId?: string;
  status?: string;
  limit?: number;
  offset?: number;
};

type PositionInput = Omit<NewLeistungsplanungPosition, "tenantId" | "leistungsplanungId">;

type CreateInput = {
  patientId: string;
  validFrom: string;
  validTo?: string;
  notes?: string;
  carePlanId?: string;
  positionen: PositionInput[];
};

type UpdateInput = {
  validFrom?: string;
  validTo?: string;
  notes?: string;
  carePlanId?: string | null;
  positionen?: PositionInput[];
};

export class LeistungsplanungService {
  constructor(private tenantId: string) {}

  async list(filters: ListFilters = {}): Promise<Leistungsplanung[]> {
    let query = db
      .select()
      .from(leistungsplanungen)
      .where(
        and(eq(leistungsplanungen.tenantId, this.tenantId), isNull(leistungsplanungen.deletedAt))
      );

    if (filters.patientId) {
      query = query.where(
        and(
          eq(leistungsplanungen.tenantId, this.tenantId),
          eq(leistungsplanungen.patientId, filters.patientId),
          isNull(leistungsplanungen.deletedAt)
        )
      );
    }

    return query
      .orderBy(desc(leistungsplanungen.createdAt))
      .limit(filters.limit ?? 50)
      .offset(filters.offset ?? 0);
  }

  async getWithPositionen(id: string): Promise<LeistungsplanungWithPositionen | null> {
    const [planung] = await db
      .select()
      .from(leistungsplanungen)
      .where(
        and(
          eq(leistungsplanungen.id, id),
          eq(leistungsplanungen.tenantId, this.tenantId),
          isNull(leistungsplanungen.deletedAt)
        )
      );

    if (!planung) return null;

    const positionen = await db
      .select()
      .from(leistungsplanungPositionen)
      .where(eq(leistungsplanungPositionen.leistungsplanungId, id))
      .orderBy(asc(leistungsplanungPositionen.position));

    return { ...planung, positionen };
  }

  async create(
    input: CreateInput,
    createdByUserId?: string
  ): Promise<LeistungsplanungWithPositionen> {
    const [planung] = await db
      .insert(leistungsplanungen)
      .values({
        tenantId: this.tenantId,
        patientId: input.patientId,
        createdByUserId,
        status: "entwurf",
        validFrom: input.validFrom,
        validTo: input.validTo,
        notes: input.notes,
        carePlanId: input.carePlanId,
        version: 1,
      })
      .returning();

    const positionen = input.positionen.length
      ? await db
          .insert(leistungsplanungPositionen)
          .values(
            input.positionen.map((p, i) => ({
              ...p,
              tenantId: this.tenantId,
              leistungsplanungId: planung.id,
              position: p.position ?? i,
            }))
          )
          .returning()
      : [];

    return { ...planung, positionen };
  }

  // Only allowed when status === 'entwurf'
  async update(id: string, input: UpdateInput): Promise<LeistungsplanungWithPositionen | null> {
    const existing = await this.getWithPositionen(id);
    if (!existing) return null;
    if (existing.status !== "entwurf") {
      throw new Error("Nur Leistungsplanungen im Entwurf-Status können bearbeitet werden");
    }

    const [updated] = await db
      .update(leistungsplanungen)
      .set({
        validFrom: input.validFrom ?? existing.validFrom,
        validTo: input.validTo !== undefined ? input.validTo : existing.validTo,
        notes: input.notes !== undefined ? input.notes : existing.notes,
        carePlanId: input.carePlanId !== undefined ? input.carePlanId : existing.carePlanId,
        updatedAt: new Date(),
      })
      .where(and(eq(leistungsplanungen.id, id), eq(leistungsplanungen.tenantId, this.tenantId)))
      .returning();

    let positionen = existing.positionen;
    if (input.positionen !== undefined) {
      // Replace all positions
      await db
        .delete(leistungsplanungPositionen)
        .where(eq(leistungsplanungPositionen.leistungsplanungId, id));

      positionen = input.positionen.length
        ? await db
            .insert(leistungsplanungPositionen)
            .values(
              input.positionen.map((p, i) => ({
                ...p,
                tenantId: this.tenantId,
                leistungsplanungId: id,
                position: p.position ?? i,
              }))
            )
            .returning()
        : [];
    }

    return { ...updated, positionen };
  }

  // Transition entwurf → freigegeben
  // Side effect: generates Einsätze (visits) in the tours module
  async freigeben(id: string, freigegebenByUserId: string): Promise<Leistungsplanung> {
    const existing = await this.getWithPositionen(id);
    if (!existing) throw new Error("Leistungsplanung nicht gefunden");
    if (existing.status !== "entwurf") {
      throw new Error("Nur Entwürfe können freigegeben werden");
    }
    if (existing.positionen.length === 0) {
      throw new Error("Leistungsplanung muss mindestens eine Position enthalten");
    }

    const [updated] = await db
      .update(leistungsplanungen)
      .set({
        status: "freigegeben",
        freigegebenAt: new Date(),
        freigegebenByUserId,
        updatedAt: new Date(),
      })
      .where(and(eq(leistungsplanungen.id, id), eq(leistungsplanungen.tenantId, this.tenantId)))
      .returning();

    return updated;
  }

  // Create a new Entwurf version from a Freigegeben plan
  // The old plan stays Freigegeben until the new version is freed
  async neueVersion(id: string, createdByUserId?: string): Promise<LeistungsplanungWithPositionen> {
    const existing = await this.getWithPositionen(id);
    if (!existing) throw new Error("Leistungsplanung nicht gefunden");
    if (existing.status !== "freigegeben") {
      throw new Error("Neue Versionen können nur von freigegebenen Planungen erstellt werden");
    }

    const newVersion = existing.version + 1;

    const [newPlanung] = await db
      .insert(leistungsplanungen)
      .values({
        tenantId: this.tenantId,
        patientId: existing.patientId,
        createdByUserId,
        parentPlanungId: existing.id,
        version: newVersion,
        status: "entwurf",
        validFrom: existing.validFrom,
        validTo: existing.validTo,
        notes: existing.notes,
        carePlanId: existing.carePlanId,
      })
      .returning();

    // Copy all positions from parent
    const positionen = existing.positionen.length
      ? await db
          .insert(leistungsplanungPositionen)
          .values(
            existing.positionen.map((p) => ({
              tenantId: this.tenantId,
              leistungsplanungId: newPlanung.id,
              leistungskomplexId: p.leistungskomplexId,
              description: p.description,
              unit: p.unit,
              frequency: p.frequency,
              unitsPerPeriod: p.unitsPerPeriod,
              priceCents: p.priceCents,
              position: p.position,
              kostentraeger: p.kostentraeger ?? "sgb_xi",
            }))
          )
          .returning()
      : [];

    return { ...newPlanung, positionen };
  }

  // Soft delete — only allowed when status === 'entwurf'
  async softDelete(id: string): Promise<void> {
    const existing = await this.getWithPositionen(id);
    if (!existing) return;
    if (existing.status !== "entwurf") {
      throw new Error("Nur Entwürfe können gelöscht werden");
    }

    await db
      .update(leistungsplanungen)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(leistungsplanungen.id, id), eq(leistungsplanungen.tenantId, this.tenantId)));
  }

  // Mark as in_abrechnung (triggered by billing module)
  async markInAbrechnung(id: string): Promise<Leistungsplanung | null> {
    const [updated] = await db
      .update(leistungsplanungen)
      .set({ status: "in_abrechnung", updatedAt: new Date() })
      .where(
        and(
          eq(leistungsplanungen.id, id),
          eq(leistungsplanungen.tenantId, this.tenantId),
          eq(leistungsplanungen.status, "freigegeben")
        )
      )
      .returning();
    return updated ?? null;
  }

  // Auto-generate a KVA (Kostenvoranschlag) from this Leistungsplanung
  // Only allowed when status === 'freigegeben' (aktiviert)
  // Looks up Kostenträger-specific prices, falls back to LK base prices
  async generateKva(id: string, createdByUserId?: string): Promise<any> {
    const planung = await this.getWithPositionen(id);
    if (!planung) throw new Error("Leistungsplanung nicht gefunden");
    if (planung.status !== "freigegeben") {
      throw new Error("KV-Generierung nur aus freigegebener Leistungsplanung möglich");
    }

    // Fetch patient with Kostenträger IK
    const [patient] = await db
      .select({
        id: patients.id,
        kostentraegerId: patients.kostentraegerId,
        versichertenNummer: patients.versichertenNummer,
      })
      .from(patients)
      .where(and(eq(patients.id, planung.patientId), eq(patients.tenantId, this.tenantId)));

    if (!patient) throw new Error("Patient nicht gefunden");

    // Build estimate items by resolving LK prices
    const estimateItemsData: any[] = [];
    for (const pos of planung.positionen) {
      let resolvedPrice = pos.priceCents;

      // Try Kostenträger-specific price first (current = no effectiveTo)
      if (pos.leistungskomplexId) {
        const [lkPrice] = await db
          .select({ preiseCents: leistungskomplexPreise.preiseCents })
          .from(leistungskomplexPreise)
          .where(
            and(
              eq(leistungskomplexPreise.lkId, pos.leistungskomplexId),
              isNull(leistungskomplexPreise.effectiveTo)
            )
          )
          .limit(1);

        if (lkPrice) {
          resolvedPrice = lkPrice.preiseCents;
        } else {
          // Fall back to LK base price
          const [lk] = await db
            .select({ basePriceCents: leistungskomplexe.basePriceCents })
            .from(leistungskomplexe)
            .where(eq(leistungskomplexe.id, pos.leistungskomplexId))
            .limit(1);

          if (lk) resolvedPrice = lk.basePriceCents;
        }
      }

      estimateItemsData.push({
        leistungskomplexId: pos.leistungskomplexId,
        description: pos.description,
        unit: pos.unit,
        frequency: pos.frequency,
        unitsPerPeriod: pos.unitsPerPeriod,
        priceCents: resolvedPrice,
        position: pos.position,
      });
    }

    const totalCents = estimateItemsData.reduce(
      (sum, item) => sum + item.priceCents * item.unitsPerPeriod,
      0
    );

    const estimateNumber = await this.nextEstimateNumber();

    const [estimate] = await db
      .insert(estimates)
      .values({
        tenantId: this.tenantId,
        patientId: planung.patientId,
        createdByUserId,
        estimateNumber,
        leistungsart: "sgb_xi_grundpflege", // default; caller can override
        validFrom: planung.validFrom,
        validTo: planung.validTo ?? planung.validFrom,
        status: "draft",
        totalCents,
        notes: planung.notes,
      })
      .returning();

    const items = await db
      .insert(estimateItems)
      .values(
        estimateItemsData.map((item) => ({
          ...item,
          tenantId: this.tenantId,
          estimateId: estimate.id,
        }))
      )
      .returning();

    return { ...estimate, items };
  }

  private async nextEstimateNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const count = await db.$count(estimates, eq(estimates.tenantId, this.tenantId));
    return `KV-${year}-${String(count + 1).padStart(4, "0")}`;
  }
}
