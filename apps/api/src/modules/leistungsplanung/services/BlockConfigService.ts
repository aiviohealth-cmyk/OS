import { and, asc, db, eq, pflegedienstBlockConfig } from "@orai/db";

export type CreateBlockConfigInput = {
  name: string;
  zeitfensterVon: string;
  zeitfensterBis: string;
  sortOrder?: number;
  isAktiviert?: boolean;
};

export type UpdateBlockConfigInput = Partial<CreateBlockConfigInput>;

export class BlockConfigService {
  constructor(private readonly tenantId: string) {}

  async list() {
    return db
      .select()
      .from(pflegedienstBlockConfig)
      .where(eq(pflegedienstBlockConfig.tenantId, this.tenantId))
      .orderBy(asc(pflegedienstBlockConfig.sortOrder));
  }

  async create(input: CreateBlockConfigInput) {
    const [row] = await db
      .insert(pflegedienstBlockConfig)
      .values({
        tenantId: this.tenantId,
        name: input.name,
        zeitfensterVon: input.zeitfensterVon,
        zeitfensterBis: input.zeitfensterBis,
        sortOrder: input.sortOrder ?? 0,
        isAktiviert: input.isAktiviert ?? true,
      })
      .returning();
    return row;
  }

  async update(id: string, input: UpdateBlockConfigInput) {
    const setData: Record<string, unknown> = { updatedAt: new Date() };
    if (input.name !== undefined) setData.name = input.name;
    if (input.zeitfensterVon !== undefined) setData.zeitfensterVon = input.zeitfensterVon;
    if (input.zeitfensterBis !== undefined) setData.zeitfensterBis = input.zeitfensterBis;
    if (input.sortOrder !== undefined) setData.sortOrder = input.sortOrder;
    if (input.isAktiviert !== undefined) setData.isAktiviert = input.isAktiviert;

    const [row] = await db
      .update(pflegedienstBlockConfig)
      .set(setData)
      .where(
        and(eq(pflegedienstBlockConfig.id, id), eq(pflegedienstBlockConfig.tenantId, this.tenantId))
      )
      .returning();
    if (!row) throw new Error(`Block config ${id} not found`);
    return row;
  }

  async delete(id: string) {
    const [deleted] = await db
      .delete(pflegedienstBlockConfig)
      .where(
        and(eq(pflegedienstBlockConfig.id, id), eq(pflegedienstBlockConfig.tenantId, this.tenantId))
      )
      .returning();
    if (!deleted) throw new Error(`Block config ${id} not found`);
    return deleted;
  }

  async getDefaults() {
    return db
      .select()
      .from(pflegedienstBlockConfig)
      .where(
        and(
          eq(pflegedienstBlockConfig.tenantId, this.tenantId),
          eq(pflegedienstBlockConfig.isAktiviert, true)
        )
      )
      .orderBy(asc(pflegedienstBlockConfig.sortOrder));
  }
}
