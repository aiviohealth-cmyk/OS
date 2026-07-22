import {
  type TenantId,
  and,
  createTenantDb,
  eq,
  sql,
  leistungsplanungen,
  leistungsplanungBlocks,
  leistungsplanungEinsaetze,
  leistungsplanungPositionen,
  patientBudgetConfig,
  patients,
  estimates,
  estimateItems,
} from "@orai/db";

export interface CreateEinsatzInput {
  blockId: string;
  name?: string | null;
  sgbParagraf?: string | null;
  leistungskomplexId?: string | null;
  wochentagBitmask: number;
  wunschzeit?: string | null;
  wunschzeitTyp: "flex" | "fix";
  reihenfolge?: number;
  positionen?: Array<{
    description: string;
    unit?: "stunde" | "einsatz" | "monat" | "einheit";
    frequency?: "daily" | "weekly" | "as_needed";
    unitsPerPeriod?: number;
    priceCents?: number;
    position?: number;
    kostentraeger?: "sgb_xi" | "sgb_v" | "sgb_xii" | "selbstzahler";
  }>;
}

export interface UpdateEinsatzInput {
  name?: string | null;
  sgbParagraf?: string | null;
  leistungskomplexId?: string | null;
  wochentagBitmask?: number;
  wunschzeit?: string | null;
  wunschzeitTyp?: "flex" | "fix";
  reihenfolge?: number;
}

export interface CloneEinsatzInput {
  targetBlockId?: string;
  nameSuffix?: string;
}

export class KlientenLpService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async getLeistungsplanungByPatient(patientId: string) {
    const db = await createTenantDb(this.tenantId);

    const patient = await db.query.patients.findFirst({
      where: and(eq(patients.id, patientId), eq(patients.tenantId, this.tenantId)),
    });

    if (!patient) {
      return null;
    }

    const activePlan = await db.query.leistungsplanungen.findFirst({
      where: and(
        eq(leistungsplanungen.patientId, patientId),
        eq(leistungsplanungen.tenantId, this.tenantId),
        eq(leistungsplanungen.status, "freigegeben")
      ),
    });

    if (!activePlan) {
      return {
        patientId,
        tageszeiten: {
          morgen: { blockId: null, einsaetze: [] },
          mittag: { blockId: null, einsaetze: [] },
          abend: { blockId: null, einsaetze: [] },
          nacht: { blockId: null, einsaetze: [] },
        },
      };
    }

    const blocks = await db.query.leistungsplanungBlocks.findMany({
      where: and(
        eq(leistungsplanungBlocks.leistungsplanungId, activePlan.id),
        eq(leistungsplanungBlocks.tenantId, this.tenantId)
      ),
    });

    const result: any = {
      patientId,
      tageszeiten: {
        morgen: { blockId: null, einsaetze: [] },
        mittag: { blockId: null, einsaetze: [] },
        abend: { blockId: null, einsaetze: [] },
        nacht: { blockId: null, einsaetze: [] },
      },
    };

    for (const block of blocks) {
      const tageszeit = block.tageszeit as keyof typeof result.tageszeiten;
      if (!result.tageszeiten[tageszeit]) continue;
      result.tageszeiten[tageszeit].blockId = block.id;

      const einsaetze = await db.query.leistungsplanungEinsaetze.findMany({
        where: and(
          eq(leistungsplanungEinsaetze.blockId, block.id),
          eq(leistungsplanungEinsaetze.tenantId, this.tenantId)
        ),
      });

      for (const einsatz of einsaetze) {
        const positionen = await db.query.leistungsplanungPositionen.findMany({
          where: and(
            eq(leistungsplanungPositionen.leistungsplanungEinsatzId, einsatz.id),
            eq(leistungsplanungPositionen.tenantId, this.tenantId)
          ),
        });

        result.tageszeiten[tageszeit].einsaetze.push({
          ...einsatz,
          positionen,
        });
      }
    }

    return result;
  }

  async createEinsatz(patientId: string, input: CreateEinsatzInput) {
    const db = await createTenantDb(this.tenantId);

    const activePlan = await db.query.leistungsplanungen.findFirst({
      where: and(
        eq(leistungsplanungen.patientId, patientId),
        eq(leistungsplanungen.tenantId, this.tenantId),
        eq(leistungsplanungen.status, "freigegeben")
      ),
    });

    if (!activePlan) {
      throw new Error("No approved Leistungsplanung found for this patient");
    }

    const block = await db.query.leistungsplanungBlocks.findFirst({
      where: and(
        eq(leistungsplanungBlocks.leistungsplanungId, activePlan.id),
        eq(leistungsplanungBlocks.tenantId, this.tenantId),
        eq(leistungsplanungBlocks.tageszeit, sql`${input.blockId}` as any)
      ),
    });

    if (!block) {
      throw new Error(`No block found for tageszeit: ${input.blockId}`);
    }

    const [einsatz] = await db
      .insert(leistungsplanungEinsaetze)
      .values({
        tenantId: this.tenantId,
        blockId: block.id,
        name: input.name,
        sgbParagraf: input.sgbParagraf,
        leistungskomplexId: input.leistungskomplexId,
        wochentagBitmask: input.wochentagBitmask,
        wunschzeit: input.wunschzeit,
        wunschzeitTyp: input.wunschzeitTyp,
        reihenfolge: input.reihenfolge ?? 0,
      })
      .returning();

    if (input.positionen && input.positionen.length > 0) {
      for (const pos of input.positionen) {
        await db.insert(leistungsplanungPositionen).values({
          tenantId: this.tenantId,
          leistungsplanungId: activePlan.id,
          leistungsplanungEinsatzId: einsatz.id,
          leistungskomplexId: input.leistungskomplexId,
          description: pos.description,
          unit: pos.unit ?? "einsatz",
          frequency: pos.frequency ?? "weekly",
          unitsPerPeriod: pos.unitsPerPeriod ?? 1,
          priceCents: pos.priceCents ?? 0,
          position: pos.position ?? 0,
          kostentraeger: pos.kostentraeger ?? "sgb_xi",
        });
      }
    }

    return einsatz;
  }

  async updateEinsatz(einsatzId: string, input: UpdateEinsatzInput) {
    const db = await createTenantDb(this.tenantId);

    const existing = await db.query.leistungsplanungEinsaetze.findFirst({
      where: and(
        eq(leistungsplanungEinsaetze.id, einsatzId),
        eq(leistungsplanungEinsaetze.tenantId, this.tenantId)
      ),
    });

    if (!existing) {
      throw new Error("Einsatz not found");
    }

    const [updated] = await db
      .update(leistungsplanungEinsaetze)
      .set({
        name: input.name !== undefined ? input.name : undefined,
        sgbParagraf: input.sgbParagraf !== undefined ? input.sgbParagraf : undefined,
        leistungskomplexId:
          input.leistungskomplexId !== undefined ? input.leistungskomplexId : undefined,
        wochentagBitmask: input.wochentagBitmask !== undefined ? input.wochentagBitmask : undefined,
        wunschzeit: input.wunschzeit !== undefined ? input.wunschzeit : undefined,
        wunschzeitTyp: input.wunschzeitTyp !== undefined ? input.wunschzeitTyp : undefined,
        reihenfolge: input.reihenfolge !== undefined ? input.reihenfolge : undefined,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(leistungsplanungEinsaetze.id, einsatzId),
          eq(leistungsplanungEinsaetze.tenantId, this.tenantId)
        )
      )
      .returning();

    return updated;
  }

  async deleteEinsatz(einsatzId: string) {
    const db = await createTenantDb(this.tenantId);

    const existing = await db.query.leistungsplanungEinsaetze.findFirst({
      where: and(
        eq(leistungsplanungEinsaetze.id, einsatzId),
        eq(leistungsplanungEinsaetze.tenantId, this.tenantId)
      ),
    });

    if (!existing) {
      throw new Error("Einsatz not found");
    }

    await db
      .delete(leistungsplanungEinsaetze)
      .where(
        and(
          eq(leistungsplanungEinsaetze.id, einsatzId),
          eq(leistungsplanungEinsaetze.tenantId, this.tenantId)
        )
      );
  }

  async cloneEinsatz(einsatzId: string, patientId: string, input?: CloneEinsatzInput) {
    const db = await createTenantDb(this.tenantId);

    const original = await db.query.leistungsplanungEinsaetze.findFirst({
      where: and(
        eq(leistungsplanungEinsaetze.id, einsatzId),
        eq(leistungsplanungEinsaetze.tenantId, this.tenantId)
      ),
    });

    if (!original) {
      throw new Error("Original Einsatz not found");
    }

    const activePlan = await db.query.leistungsplanungen.findFirst({
      where: and(
        eq(leistungsplanungen.patientId, patientId),
        eq(leistungsplanungen.tenantId, this.tenantId),
        eq(leistungsplanungen.status, "freigegeben")
      ),
    });

    if (!activePlan) {
      throw new Error("No approved Leistungsplanung found for this patient");
    }

    const targetBlockId = input?.targetBlockId || original.blockId;

    const existingEinsaetze = await db.query.leistungsplanungEinsaetze.findMany({
      where: and(
        eq(leistungsplanungEinsaetze.blockId, targetBlockId),
        eq(leistungsplanungEinsaetze.tenantId, this.tenantId)
      ),
    });

    const baseName = input?.nameSuffix || original.name || "Einsatz";
    const nameMatch = baseName.match(/^(.*?)(\d+)$/);
    const namePrefix = nameMatch ? nameMatch[1] : baseName;
    const lastNameNum = nameMatch ? Number.parseInt(nameMatch[2]) : 0;

    const maxNum = existingEinsaetze.reduce((maxNum, einsatz) => {
      if (!einsatz.name) return maxNum;
      const match = einsatz.name.match(
        new RegExp(`${namePrefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\d+)`)
      );
      if (match) {
        return Math.max(maxNum, Number.parseInt(match[1]));
      }
      return maxNum;
    }, lastNameNum);

    const newName = `${namePrefix}${maxNum + 1}`;

    const [cloned] = await db
      .insert(leistungsplanungEinsaetze)
      .values({
        tenantId: this.tenantId,
        blockId: targetBlockId,
        name: newName,
        sgbParagraf: original.sgbParagraf,
        leistungskomplexId: original.leistungskomplexId,
        wochentagBitmask: original.wochentagBitmask,
        wunschzeit: original.wunschzeit,
        wunschzeitTyp: original.wunschzeitTyp,
        reihenfolge: original.reihenfolge,
      })
      .returning();

    const originalPositionen = await db.query.leistungsplanungPositionen.findMany({
      where: and(
        eq(leistungsplanungPositionen.leistungsplanungEinsatzId, einsatzId),
        eq(leistungsplanungPositionen.tenantId, this.tenantId)
      ),
    });

    for (const pos of originalPositionen) {
      await db.insert(leistungsplanungPositionen).values({
        tenantId: this.tenantId,
        leistungsplanungId: activePlan.id,
        leistungsplanungEinsatzId: cloned.id,
        leistungskomplexId: pos.leistungskomplexId,
        description: pos.description,
        unit: pos.unit,
        frequency: pos.frequency,
        unitsPerPeriod: pos.unitsPerPeriod,
        priceCents: pos.priceCents,
        position: pos.position,
        kostentraeger: pos.kostentraeger,
      });
    }

    return cloned;
  }

  async getPatientBudgets(patientId: string) {
    const db = await createTenantDb(this.tenantId);

    const budget = await db.query.patientBudgetConfig.findFirst({
      where: eq(patientBudgetConfig.patientId, patientId),
    });

    return budget || null;
  }

  async createKostenvoranschlag(patientId: string) {
    const db = await createTenantDb(this.tenantId);

    const activePlan = await db.query.leistungsplanungen.findFirst({
      where: and(
        eq(leistungsplanungen.patientId, patientId),
        eq(leistungsplanungen.tenantId, this.tenantId),
        eq(leistungsplanungen.status, "freigegeben")
      ),
    });

    if (!activePlan) {
      throw new Error("No approved Leistungsplanung found for this patient");
    }

    const [estimate] = await db
      .insert(estimates)
      .values({
        tenantId: this.tenantId,
        patientId,
        estimateNumber: `KVA-${Date.now()}`,
        leistungsart: "sgb_xi_grundpflege",
        validFrom: activePlan.validFrom,
        validTo: activePlan.validTo ?? activePlan.validFrom,
        status: "draft",
        totalCents: 0,
      })
      .returning();

    const einsaetze = await db.query.leistungsplanungEinsaetze.findMany({
      where: and(
        eq(leistungsplanungEinsaetze.tenantId, this.tenantId),
        eq(
          leistungsplanungEinsaetze.blockId,
          sql`(SELECT id FROM leistungsplanung_blocks WHERE leistungsplanung_id = ${activePlan.id})`
        )
      ),
    });

    for (const einsatz of einsaetze) {
      const positionen = await db.query.leistungsplanungPositionen.findMany({
        where: and(
          eq(leistungsplanungPositionen.leistungsplanungEinsatzId, einsatz.id),
          eq(leistungsplanungPositionen.tenantId, this.tenantId)
        ),
      });

      for (const pos of positionen) {
        await db.insert(estimateItems).values({
          tenantId: this.tenantId,
          estimateId: estimate.id,
          leistungskomplexId: pos.leistungskomplexId,
          description: pos.description,
          unit: pos.unit,
          unitsPerPeriod: pos.unitsPerPeriod,
          priceCents: pos.priceCents,
          frequency: pos.frequency,
        });
      }
    }

    return estimate;
  }

  async getKostenvoranschlaege(patientId: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.estimates.findMany({
      where: and(eq(estimates.patientId, patientId), eq(estimates.tenantId, this.tenantId)),
    });
  }
}
