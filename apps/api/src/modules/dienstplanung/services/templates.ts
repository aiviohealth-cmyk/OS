// @ts-nocheck
import { db } from "@aivio/db";
import { shiftTemplates, eq, and } from "@aivio/db";
import type { ShiftTemplate, NewShiftTemplate } from "@aivio/db";

type CreateInput = Omit<NewShiftTemplate, "id" | "tenantId" | "createdAt" | "updatedAt">;
type UpdateInput = Partial<
  Pick<
    NewShiftTemplate,
    "name" | "shiftType" | "startTime" | "endTime" | "requiredQualifications" | "isActive"
  >
>;

export class TemplatesService {
  constructor(private tenantId: string) {}

  async list(activeOnly = true): Promise<ShiftTemplate[]> {
    const conditions = [eq(shiftTemplates.tenantId, this.tenantId)];
    if (activeOnly) conditions.push(eq(shiftTemplates.isActive, true));
    return db
      .select()
      .from(shiftTemplates)
      .where(and(...conditions))
      .orderBy(shiftTemplates.name);
  }

  async getById(id: string): Promise<ShiftTemplate | null> {
    const [tpl] = await db
      .select()
      .from(shiftTemplates)
      .where(and(eq(shiftTemplates.id, id), eq(shiftTemplates.tenantId, this.tenantId)));
    return tpl ?? null;
  }

  async create(input: CreateInput): Promise<ShiftTemplate> {
    const [tpl] = await db
      .insert(shiftTemplates)
      .values({ ...input, tenantId: this.tenantId })
      .returning();
    return tpl!;
  }

  async update(id: string, data: UpdateInput): Promise<ShiftTemplate | null> {
    const [updated] = await db
      .update(shiftTemplates)
<<<<<<< HEAD
      .set({ ...data, updatedAt: new Date() } as any)
=======
      .set({ ...data, updatedAt: new Date() })
>>>>>>> develop
      .where(and(eq(shiftTemplates.id, id), eq(shiftTemplates.tenantId, this.tenantId)))
      .returning();
    return updated ?? null;
  }

<<<<<<< HEAD
  async delete(id: string): Promise<ShiftTemplate | null> {
    const [deleted] = await db
      .delete(shiftTemplates)
      .where(and(eq(shiftTemplates.id, id), eq(shiftTemplates.tenantId, this.tenantId)))
      .returning();
    return deleted ?? null;
=======
  async delete(id: string): Promise<void> {
    await db
      .delete(shiftTemplates)
      .where(and(eq(shiftTemplates.id, id), eq(shiftTemplates.tenantId, this.tenantId)));
>>>>>>> develop
  }
}
