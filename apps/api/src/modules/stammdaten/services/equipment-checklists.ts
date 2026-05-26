import { eq, and } from "@aivio/db";
import { db, equipmentChecklist } from "@aivio/db";
import type {
  EquipmentChecklistItem,
  EquipmentChecklistUpdate,
} from "../../../schemas/stammdaten.js";

export class EquipmentChecklistService {
  private tenantId: string;

  constructor(tenantId: string) {
    this.tenantId = tenantId;
  }

  async getChecklist(clientId: string): Promise<EquipmentChecklistItem[]> {
    const results = await db
      .select()
      .from(equipmentChecklist)
      .where(
        and(
          eq(equipmentChecklist.clientId, clientId),
          eq(equipmentChecklist.tenantId, this.tenantId)
        )
      )
      .orderBy(equipmentChecklist.equipmentType);

    return results.map((row) => ({
      equipmentType: row.equipmentType as EquipmentChecklistItem["equipmentType"],
      status: row.status as EquipmentChecklistItem["status"],
      notes: row.notes ?? undefined,
    }));
  }

  async upsertItem(
    clientId: string,
    equipmentType: string,
    data: EquipmentChecklistUpdate
  ): Promise<EquipmentChecklistItem> {
    const existing = await db.query.equipmentChecklist?.findFirst({
      where: and(
        eq(equipmentChecklist.clientId, clientId),
        eq(equipmentChecklist.tenantId, this.tenantId),
        eq(equipmentChecklist.equipmentType, equipmentType as any)
      ),
    });

    if (existing) {
      const [updated] = await db
        .update(equipmentChecklist)
        .set({
          status: data.status as any,
          notes: data.notes ?? null,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(equipmentChecklist.clientId, clientId),
            eq(equipmentChecklist.tenantId, this.tenantId),
            eq(equipmentChecklist.equipmentType, equipmentType as any)
          )
        )
        .returning();

      return {
        equipmentType: updated.equipmentType as EquipmentChecklistItem["equipmentType"],
        status: updated.status as EquipmentChecklistItem["status"],
        notes: updated.notes ?? undefined,
      };
    }
    const [created] = await db
      .insert(equipmentChecklist)
      .values({
        tenantId: this.tenantId,
        clientId,
        equipmentType: equipmentType as any,
        status: (data.status ?? "missing") as any,
        notes: data.notes ?? null,
      })
      .returning();

    return {
      equipmentType: created.equipmentType as EquipmentChecklistItem["equipmentType"],
      status: created.status as EquipmentChecklistItem["status"],
      notes: created.notes ?? undefined,
    };
  }

  async updateItems(
    clientId: string,
    items: EquipmentChecklistUpdate[]
  ): Promise<EquipmentChecklistItem[]> {
    const results: EquipmentChecklistItem[] = [];

    for (const item of items) {
      if (item.equipmentType) {
        const result = await this.upsertItem(clientId, item.equipmentType, item);
        results.push(result);
      }
    }

    return results;
  }
}
