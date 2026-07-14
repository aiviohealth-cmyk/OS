import {
  and,
  asc,
  db,
  desc,
  eq,
  leistungsplanungBlocks,
  leistungsplanungEinsaetze,
  leistungsplanungen,
  pflegedienstBlockConfig,
} from "@orai/db";

export interface CreateVersionInput {
  validFrom: string;
  validTo?: string;
  notes?: string;
  carePlanId?: string;
}

export interface UpdateVersionInput {
  validTo?: string;
  notes?: string;
  status?: string;
}

export interface UpsertBlockInput {
  id?: string;
  name: string;
  zeitfensterStart: string;
  zeitfensterEnd: string;
  reihenfolge?: number;
  isCustom?: boolean;
  einsaetze?: UpsertEinsatzInput[];
}

export interface UpsertEinsatzInput {
  id?: string;
  sgbParagraf?: string;
  leistungskomplexId?: string;
  wochentagBitmask: number;
  wunschzeit?: string;
  wunschzeitTyp?: "flex" | "fix";
  reihenfolge?: number;
}

export class LpVersionService {
  constructor(private readonly tenantId: string) {}

  async listByPatient(patientId: string) {
    const rows = await db
      .select()
      .from(leistungsplanungen)
      .where(
        and(
          eq(leistungsplanungen.tenantId, this.tenantId),
          eq(leistungsplanungen.patientId, patientId)
        )
      )
      .orderBy(desc(leistungsplanungen.version));

    const maxVersion = rows.length > 0 ? Math.max(...rows.map((r) => r.version)) : 0;
    return rows.map((r) => ({ ...r, isCurrent: r.version === maxVersion }));
  }

  async findById(id: string) {
    const lp = await db.query.leistungsplanungen.findFirst({
      where: and(eq(leistungsplanungen.id, id), eq(leistungsplanungen.tenantId, this.tenantId)),
    });
    if (!lp) return null;

    const blocks = await db
      .select()
      .from(leistungsplanungBlocks)
      .where(eq(leistungsplanungBlocks.leistungsplanungId, id))
      .orderBy(asc(leistungsplanungBlocks.reihenfolge));

    const einsaetzeRows = await db
      .select()
      .from(leistungsplanungEinsaetze)
      .where(eq(leistungsplanungEinsaetze.tenantId, this.tenantId))
      .orderBy(asc(leistungsplanungEinsaetze.reihenfolge));

    // Filter to blocks belonging to this LP, then group by blockId
    const blockIds = new Set(blocks.map((b) => b.id));
    const einsaetzeByBlock = new Map<string, typeof einsaetzeRows>();
    for (const e of einsaetzeRows) {
      if (!blockIds.has(e.blockId)) continue;
      const arr = einsaetzeByBlock.get(e.blockId) ?? [];
      arr.push(e);
      einsaetzeByBlock.set(e.blockId, arr);
    }

    return {
      ...lp,
      blocks: blocks.map((b) => ({ ...b, einsaetze: einsaetzeByBlock.get(b.id) ?? [] })),
    };
  }

  async createVersion(patientId: string, data: CreateVersionInput, userId?: string) {
    // Get latest existing version
    const [latest] = await db
      .select()
      .from(leistungsplanungen)
      .where(
        and(
          eq(leistungsplanungen.tenantId, this.tenantId),
          eq(leistungsplanungen.patientId, patientId)
        )
      )
      .orderBy(desc(leistungsplanungen.version))
      .limit(1);

    const nextVersion = latest ? latest.version + 1 : 1;

    const [newLp] = await db
      .insert(leistungsplanungen)
      .values({
        tenantId: this.tenantId,
        patientId,
        version: nextVersion,
        validFrom: data.validFrom,
        validTo: data.validTo ?? null,
        notes: data.notes ?? null,
        carePlanId: data.carePlanId ?? null,
        parentPlanungId: latest?.id ?? null,
        createdByUserId: userId ?? null,
      } as any)
      .returning();

    if (latest) {
      await this.copyBlocksFromVersion(latest.id, newLp.id);
    } else {
      await this.loadDefaultBlocks(newLp.id);
    }

    return newLp;
  }

  private async copyBlocksFromVersion(sourceId: string, targetId: string) {
    const sourceBlocks = await db
      .select()
      .from(leistungsplanungBlocks)
      .where(eq(leistungsplanungBlocks.leistungsplanungId, sourceId))
      .orderBy(asc(leistungsplanungBlocks.reihenfolge));

    for (const b of sourceBlocks) {
      const [newBlock] = await db
        .insert(leistungsplanungBlocks)
        .values({
          tenantId: this.tenantId,
          leistungsplanungId: targetId,
          name: b.name,
          zeitfensterStart: b.zeitfensterStart,
          zeitfensterEnd: b.zeitfensterEnd,
          reihenfolge: b.reihenfolge,
          isCustom: b.isCustom,
        })
        .returning();

      const sourceEinsaetze = await db
        .select()
        .from(leistungsplanungEinsaetze)
        .where(eq(leistungsplanungEinsaetze.blockId, b.id));

      if (sourceEinsaetze.length > 0) {
        await db.insert(leistungsplanungEinsaetze).values(
          sourceEinsaetze.map((e) => ({
            tenantId: this.tenantId,
            blockId: newBlock.id,
            sgbParagraf: e.sgbParagraf,
            leistungskomplexId: e.leistungskomplexId,
            wochentagBitmask: e.wochentagBitmask,
            wunschzeit: e.wunschzeit,
            wunschzeitTyp: e.wunschzeitTyp,
            reihenfolge: e.reihenfolge,
          }))
        );
      }
    }
  }

  private async loadDefaultBlocks(lpId: string) {
    const defaults = await db
      .select()
      .from(pflegedienstBlockConfig)
      .where(
        and(
          eq(pflegedienstBlockConfig.tenantId, this.tenantId),
          eq(pflegedienstBlockConfig.isAktiviert, true)
        )
      )
      .orderBy(asc(pflegedienstBlockConfig.sortOrder));

    if (defaults.length === 0) return;

    await db.insert(leistungsplanungBlocks).values(
      defaults.map((d) => ({
        tenantId: this.tenantId,
        leistungsplanungId: lpId,
        name: d.name,
        zeitfensterStart: d.zeitfensterVon,
        zeitfensterEnd: d.zeitfensterBis,
        reihenfolge: d.sortOrder,
        isCustom: false,
      }))
    );
  }

  async updateVersion(id: string, data: UpdateVersionInput) {
    const [row] = await db
      .update(leistungsplanungen)
      .set({
        ...(data.validTo !== undefined && { validTo: data.validTo }),
        ...(data.notes !== undefined && { notes: data.notes }),
        ...(data.status !== undefined && { status: data.status as any }),
        updatedAt: new Date(),
      })
      .where(and(eq(leistungsplanungen.id, id), eq(leistungsplanungen.tenantId, this.tenantId)))
      .returning();
    if (!row) throw new Error("LP_NOT_FOUND");
    return row;
  }

  async upsertBlocks(lpId: string, blocks: UpsertBlockInput[]) {
    // Delete blocks not in the new list
    const keepIds = blocks.filter((b) => b.id).map((b) => b.id as string);
    const existing = await db
      .select({ id: leistungsplanungBlocks.id })
      .from(leistungsplanungBlocks)
      .where(eq(leistungsplanungBlocks.leistungsplanungId, lpId));

    for (const ex of existing) {
      if (!keepIds.includes(ex.id)) {
        await db.delete(leistungsplanungBlocks).where(eq(leistungsplanungBlocks.id, ex.id));
      }
    }

    // Upsert each block
    const result = [];
    for (const b of blocks) {
      let blockId: string;
      if (b.id) {
        const [updated] = await db
          .update(leistungsplanungBlocks)
          .set({
            name: b.name,
            zeitfensterStart: b.zeitfensterStart,
            zeitfensterEnd: b.zeitfensterEnd,
            reihenfolge: b.reihenfolge ?? 0,
            isCustom: b.isCustom ?? true,
            updatedAt: new Date(),
          })
          .where(eq(leistungsplanungBlocks.id, b.id))
          .returning();
        blockId = updated.id;
        result.push(updated);
      } else {
        const [inserted] = await db
          .insert(leistungsplanungBlocks)
          .values({
            tenantId: this.tenantId,
            leistungsplanungId: lpId,
            name: b.name,
            zeitfensterStart: b.zeitfensterStart,
            zeitfensterEnd: b.zeitfensterEnd,
            reihenfolge: b.reihenfolge ?? 0,
            isCustom: b.isCustom ?? true,
          })
          .returning();
        blockId = inserted.id;
        result.push(inserted);
      }

      if (b.einsaetze) {
        await this.upsertEinsaetze(blockId, b.einsaetze);
      }
    }
    return result;
  }

  private async upsertEinsaetze(blockId: string, einsaetze: UpsertEinsatzInput[]) {
    const keepIds = einsaetze.filter((e) => e.id).map((e) => e.id as string);
    const existing = await db
      .select({ id: leistungsplanungEinsaetze.id })
      .from(leistungsplanungEinsaetze)
      .where(eq(leistungsplanungEinsaetze.blockId, blockId));

    for (const ex of existing) {
      if (!keepIds.includes(ex.id)) {
        await db.delete(leistungsplanungEinsaetze).where(eq(leistungsplanungEinsaetze.id, ex.id));
      }
    }

    for (const e of einsaetze) {
      if (e.id) {
        await db
          .update(leistungsplanungEinsaetze)
          .set({
            sgbParagraf: e.sgbParagraf ?? null,
            leistungskomplexId: e.leistungskomplexId ?? null,
            wochentagBitmask: e.wochentagBitmask,
            wunschzeit: e.wunschzeit ?? null,
            wunschzeitTyp: (e.wunschzeitTyp ?? "flex") as any,
            reihenfolge: e.reihenfolge ?? 0,
            updatedAt: new Date(),
          })
          .where(eq(leistungsplanungEinsaetze.id, e.id));
      } else {
        await db.insert(leistungsplanungEinsaetze).values({
          tenantId: this.tenantId,
          blockId,
          sgbParagraf: e.sgbParagraf ?? null,
          leistungskomplexId: e.leistungskomplexId ?? null,
          wochentagBitmask: e.wochentagBitmask,
          wunschzeit: e.wunschzeit ?? null,
          wunschzeitTyp: (e.wunschzeitTyp ?? "flex") as any,
          reihenfolge: e.reihenfolge ?? 0,
        });
      }
    }
  }
}
