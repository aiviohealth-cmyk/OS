// @ts-nocheck
import { db } from "@aivio/db";
import { qualificationConstraints, eq, and } from "@aivio/db";
import type { QualificationConstraint, NewQualificationConstraint } from "@aivio/db";

type CreateInput = Omit<NewQualificationConstraint, "id" | "tenantId" | "createdAt" | "updatedAt">;
type UpdateInput = Partial<
  Pick<NewQualificationConstraint, "shiftType" | "requiredQualification" | "minCount" | "maxCount">
>;

export class ConstraintsService {
  constructor(private tenantId: string) {}

  async list(shiftType?: string): Promise<QualificationConstraint[]> {
    const conditions = [eq(qualificationConstraints.tenantId, this.tenantId)];
    if (shiftType)
      conditions.push(
        eq(qualificationConstraints.shiftType, shiftType as QualificationConstraint["shiftType"])
      );
    return db
      .select()
      .from(qualificationConstraints)
      .where(and(...conditions))
      .orderBy(qualificationConstraints.shiftType);
  }

  async getById(id: string): Promise<QualificationConstraint | null> {
    const [c] = await db
      .select()
      .from(qualificationConstraints)
      .where(
        and(
          eq(qualificationConstraints.id, id),
          eq(qualificationConstraints.tenantId, this.tenantId)
        )
      );
    return c ?? null;
  }

  async create(input: CreateInput): Promise<QualificationConstraint> {
    const [c] = await db
      .insert(qualificationConstraints)
      .values({ ...input, tenantId: this.tenantId })
      .returning();
    return c!;
  }

  async update(id: string, data: UpdateInput): Promise<QualificationConstraint | null> {
    const [updated] = await db
      .update(qualificationConstraints)
<<<<<<< HEAD
      .set({ ...data, updatedAt: new Date() } as any)
=======
      .set({ ...data, updatedAt: new Date() })
>>>>>>> develop
      .where(
        and(
          eq(qualificationConstraints.id, id),
          eq(qualificationConstraints.tenantId, this.tenantId)
        )
      )
      .returning();
    return updated ?? null;
  }

<<<<<<< HEAD
  async delete(id: string): Promise<QualificationConstraint | null> {
    const [deleted] = await db
=======
  async delete(id: string): Promise<void> {
    await db
>>>>>>> develop
      .delete(qualificationConstraints)
      .where(
        and(
          eq(qualificationConstraints.id, id),
          eq(qualificationConstraints.tenantId, this.tenantId)
        )
<<<<<<< HEAD
      )
      .returning();
    return deleted ?? null;
=======
      );
>>>>>>> develop
  }
}
