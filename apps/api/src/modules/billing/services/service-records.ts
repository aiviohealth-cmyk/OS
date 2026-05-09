// @ts-nocheck
import { db } from "@aivio/db";
import {
  serviceRecords,
  type ServiceRecord,
  type NewServiceRecord,
} from "@aivio/db";
import { eq, and, desc } from "@aivio/db";

export class ServiceRecordService {
  async createServiceRecord(
    tenantId: string,
    data: Omit<NewServiceRecord, "tenantId">,
  ): Promise<ServiceRecord> {
    const [record] = await db
      .insert(serviceRecords)
      .values({ ...data, tenantId })
      .returning();
    return record;
  }

  async getServiceRecord(
    tenantId: string,
    recordId: string,
  ): Promise<ServiceRecord | undefined> {
    const [record] = await db
      .select()
      .from(serviceRecords)
      .where(
        and(
          eq(serviceRecords.id, recordId),
          eq(serviceRecords.tenantId, tenantId),
        ),
      );
    return record;
  }

  async listServiceRecords(
    tenantId: string,
    filters?: {
      patientId?: string;
      staffId?: string;
      status?: string;
      limit?: number;
      offset?: number;
    },
  ): Promise<ServiceRecord[]> {
    let query = db
      .select()
      .from(serviceRecords)
      .where(eq(serviceRecords.tenantId, tenantId));

    if (filters?.patientId) {
      query = query.where(eq(serviceRecords.patientId, filters.patientId));
    }

    if (filters?.staffId) {
      query = query.where(eq(serviceRecords.staffId, filters.staffId));
    }

    if (filters?.status) {
      query = query.where(eq(serviceRecords.status, filters.status as any));
    }

    const limit = filters?.limit ?? 100;
    const offset = filters?.offset ?? 0;

    return query
      .orderBy(desc(serviceRecords.performedAt))
      .limit(limit)
      .offset(offset);
  }

  async confirmServiceRecord(
    tenantId: string,
    recordId: string,
    confirmedByStaffId: string,
  ): Promise<ServiceRecord> {
    const [record] = await db
      .update(serviceRecords)
      .set({
        status: "confirmed",
        confirmedByStaffId,
        confirmedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(serviceRecords.id, recordId),
          eq(serviceRecords.tenantId, tenantId),
        ),
      )
      .returning();

    if (!record) {
      throw new Error(`Service record ${recordId} not found`);
    }

    return record;
  }

  async cancelServiceRecord(
    tenantId: string,
    recordId: string,
  ): Promise<ServiceRecord> {
    const [record] = await db
      .update(serviceRecords)
      .set({
        status: "cancelled",
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(serviceRecords.id, recordId),
          eq(serviceRecords.tenantId, tenantId),
        ),
      )
      .returning();

    if (!record) {
      throw new Error(`Service record ${recordId} not found`);
    }

    return record;
  }
}

export const serviceRecordService = new ServiceRecordService();
