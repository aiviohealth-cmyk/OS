import {
  type TenantId,
  createTenantDb,
  docEntries,
  patients,
  staff,
  eq,
  and,
  desc,
  sql,
} from "@aivio/db";
import type { CreateDocEntry, UpdateDocEntry } from "../schemas/index.js";

export class DocEntriesService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async create(data: CreateDocEntry, createdBy: string) {
    const db = await createTenantDb(this.tenantId);

    const [result] = await db
      .insert(docEntries)
      .values({
        tenantId: this.tenantId,
        patientId: data.patientId,
        docType: data.docType,
        templateId: data.templateId || null,
        createdBy,
        content: data.content || {},
        status: "DRAFT",
        clientId: data.clientId,
      } as any)
      .returning();

    return result;
  }

  async findById(id: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.docEntries.findFirst({
      where: and(eq(docEntries.id, id), eq(docEntries.tenantId, this.tenantId)),
    });
  }

  async findByPatientId(
    patientId: string,
    filters?: {
      docType?: string;
      status?: string;
      dateFrom?: string;
      dateTo?: string;
    },
  ) {
    const db = await createTenantDb(this.tenantId);

    const whereConditions = [
      eq(docEntries.patientId, patientId),
      eq(docEntries.tenantId, this.tenantId),
      sql`${docEntries.deletedAt} IS NULL`,
    ];

    if (filters?.docType) {
      whereConditions.push(eq(docEntries.docType, filters.docType as any));
    }
    if (filters?.status) {
      whereConditions.push(eq(docEntries.status, filters.status as any));
    }

    return db.query.docEntries.findMany({
      where: and(...whereConditions),
      orderBy: desc(docEntries.createdAt),
    });
  }

  async update(id: string, data: UpdateDocEntry) {
    const db = await createTenantDb(this.tenantId);

    const [result] = await db
      .update(docEntries)
      .set({
        ...(data.content && { content: data.content }),
        ...(data.status && { status: data.status }),
        updatedAt: new Date(),
      } as any)
      .where(and(eq(docEntries.id, id), eq(docEntries.tenantId, this.tenantId)))
      .returning();

    return result;
  }

  async sign(id: string, signedBy: string) {
    const db = await createTenantDb(this.tenantId);

    const [result] = await db
      .update(docEntries)
      .set({
        status: "FINAL",
        signedBy,
        signedAt: new Date(),
        updatedAt: new Date(),
      } as any)
      .where(and(eq(docEntries.id, id), eq(docEntries.tenantId, this.tenantId)))
      .returning();

    return result;
  }

  async delete(id: string) {
    const db = await createTenantDb(this.tenantId);

    const [result] = await db
      .update(docEntries)
      .set({
        deletedAt: new Date(),
        updatedAt: new Date(),
      } as any)
      .where(
        and(
          eq(docEntries.id, id),
          eq(docEntries.tenantId, this.tenantId),
          eq(docEntries.status, "DRAFT"),
        ),
      )
      .returning();

    return result;
  }

  async bulkSync(syncPayloads: Array<any>) {
    const db = await createTenantDb(this.tenantId);

    const synced = [];
    const errors = [];
    const conflicts = [];

    for (const payload of syncPayloads) {
      try {
        // Check for duplicate by clientId
        const existing = await db.query.docEntries.findFirst({
          where: eq(docEntries.clientId, payload.clientId),
        });

        if (existing) {
          synced.push({ clientId: payload.clientId, serverId: existing.id });
        } else {
          const [created] = await db
            .insert(docEntries)
            .values({
              tenantId: this.tenantId,
              patientId: payload.patientId,
              docType: payload.docType,
              content: payload.content,
              status: payload.status,
              clientId: payload.clientId,
              createdAt: new Date(payload.createdAt),
              updatedAt: new Date(payload.createdAt),
            } as any)
            .returning();

          synced.push({ clientId: payload.clientId, serverId: created.id });
        }
      } catch (error: any) {
        errors.push({
          clientId: payload.clientId,
          error: error.message,
        });
      }
    }

    return { synced, conflicts, errors };
  }

  async getDeltaSync(after: Date) {
    const db = await createTenantDb(this.tenantId);

    return db.query.docEntries.findMany({
      where: and(
        eq(docEntries.tenantId, this.tenantId),
        sql`${docEntries.updatedAt} > ${after}`,
      ),
      orderBy: desc(docEntries.updatedAt),
    });
  }
}
