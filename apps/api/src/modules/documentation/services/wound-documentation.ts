import {
  type TenantId,
  createTenantDb,
  woundDocumentation,
  eq,
  and,
  desc,
} from "@aivio/db";
import type {
  CreateWoundDocumentation,
  UpdateWoundDocumentation,
} from "../schemas/index.js";
import { getPresignedUrl } from "./storage.js";

export class WoundDocumentationService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async findByPatientId(patientId: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.woundDocumentation.findMany({
      where: and(
        eq(woundDocumentation.patientId, patientId),
        eq(woundDocumentation.tenantId, this.tenantId),
      ),
      orderBy: desc(woundDocumentation.assessmentDate),
    });
  }

  async findById(id: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.woundDocumentation.findFirst({
      where: and(
        eq(woundDocumentation.id, id),
        eq(woundDocumentation.tenantId, this.tenantId),
      ),
    });
  }

  async create(data: CreateWoundDocumentation, createdBy: string) {
    const db = await createTenantDb(this.tenantId);

    const [result] = await db
      .insert(woundDocumentation)
      .values({
        tenantId: this.tenantId,
        patientId: data.patientId,
        woundLocation: data.woundLocation,
        woundType: data.woundType,
        assessmentDate: data.assessmentDate,
        lengthMm: data.lengthMm ?? null,
        widthMm: data.widthMm ?? null,
        depthMm: data.depthMm ?? null,
        woundStage: data.woundStage ?? null,
        exudateType: data.exudateType ?? null,
        exudateAmount: data.exudateAmount ?? null,
        surroundingTissue: data.surroundingTissue ?? null,
        treatmentUsed: data.treatmentUsed ?? null,
        dressingType: data.dressingType ?? null,
        notes: data.notes ?? null,
        createdBy,
        clientId: data.clientId ?? null,
      } as any)
      .returning();

    return result;
  }

  async update(id: string, data: UpdateWoundDocumentation) {
    const db = await createTenantDb(this.tenantId);

    const [result] = await db
      .update(woundDocumentation)
      .set({
        ...(data.woundLocation !== undefined && {
          woundLocation: data.woundLocation,
        }),
        ...(data.woundType !== undefined && { woundType: data.woundType }),
        ...(data.assessmentDate !== undefined && {
          assessmentDate: data.assessmentDate,
        }),
        ...(data.lengthMm !== undefined && { lengthMm: data.lengthMm }),
        ...(data.widthMm !== undefined && { widthMm: data.widthMm }),
        ...(data.depthMm !== undefined && { depthMm: data.depthMm }),
        ...(data.woundStage !== undefined && { woundStage: data.woundStage }),
        ...(data.exudateType !== undefined && {
          exudateType: data.exudateType,
        }),
        ...(data.exudateAmount !== undefined && {
          exudateAmount: data.exudateAmount,
        }),
        ...(data.surroundingTissue !== undefined && {
          surroundingTissue: data.surroundingTissue,
        }),
        ...(data.treatmentUsed !== undefined && {
          treatmentUsed: data.treatmentUsed,
        }),
        ...(data.dressingType !== undefined && {
          dressingType: data.dressingType,
        }),
        ...(data.notes !== undefined && { notes: data.notes }),
        updatedAt: new Date(),
      } as any)
      .where(
        and(
          eq(woundDocumentation.id, id),
          eq(woundDocumentation.tenantId, this.tenantId),
        ),
      )
      .returning();

    return result;
  }

  async savePhotoKey(id: string, storageKey: string) {
    const db = await createTenantDb(this.tenantId);

    const [result] = await db
      .update(woundDocumentation)
      .set({
        photoStorageKey: storageKey,
        updatedAt: new Date(),
      } as any)
      .where(
        and(
          eq(woundDocumentation.id, id),
          eq(woundDocumentation.tenantId, this.tenantId),
        ),
      )
      .returning();

    return result;
  }

  async getPhotoPresignedUrl(id: string): Promise<string> {
    const db = await createTenantDb(this.tenantId);

    const record = await db.query.woundDocumentation.findFirst({
      where: and(
        eq(woundDocumentation.id, id),
        eq(woundDocumentation.tenantId, this.tenantId),
      ),
    });

    if (!record || !(record as any).photoStorageKey) {
      throw Object.assign(new Error("Foto nicht gefunden"), {
        statusCode: 404,
      });
    }

    return getPresignedUrl((record as any).photoStorageKey);
  }
}
