import { type TenantId, createTenantDb } from "@packages/db";
import { contracts, contractLeistungen } from "@packages/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import type { ContractCreate, ContractUpdate } from "../../../schemas/stammdaten.js";

export class ContractsService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async create(data: ContractCreate) {
    const db = await createTenantDb(this.tenantId);

    const result = await db
      .insert(contracts)
      .values({
        tenantId: this.tenantId,
        patientId: data.patientId,
        kostentraegerId: data.kostentraegerId,
        contractNumber: data.contractNumber,
        sgbType: data.sgbType,
        bundesland: data.bundesland || "NRW",
        startDate: data.startDate,
        endDate: data.endDate,
        documentUrl: data.documentUrl,
        status: "active",
      } as any)
      .returning();

    return result[0];
  }

  async findById(id: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.contracts.findFirst({
      where: and(eq(contracts.id, id), eq(contracts.tenantId, this.tenantId)),
    });
  }

  async findByPatient(patientId: string, page: number = 1, limit: number = 10) {
    const db = await createTenantDb(this.tenantId);
    const offset = (page - 1) * limit;

    const whereConditions = [
      eq(contracts.tenantId, this.tenantId),
      eq(contracts.patientId, patientId),
      eq(contracts.status, "active"),
    ];

    const [data, countResult] = await Promise.all([
      db
        .select()
        .from(contracts)
        .where(and(...whereConditions))
        .orderBy(desc(contracts.startDate))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`COUNT(*)` })
        .from(contracts)
        .where(and(...whereConditions)),
    ]);

    return {
      data,
      total: countResult[0]?.count ?? 0,
    };
  }

  async list(page: number = 1, limit: number = 50, filters?: { status?: string }) {
    const db = await createTenantDb(this.tenantId);
    const offset = (page - 1) * limit;

    const whereConditions: any[] = [eq(contracts.tenantId, this.tenantId)];

    if (filters?.status) {
      whereConditions.push(eq(contracts.status, filters.status as any));
    }

    const [data, countResult] = await Promise.all([
      db
        .select()
        .from(contracts)
        .where(and(...whereConditions))
        .orderBy(desc(contracts.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`COUNT(*)` })
        .from(contracts)
        .where(and(...whereConditions)),
    ]);

    return {
      data,
      total: countResult[0]?.count ?? 0,
    };
  }

  async update(id: string, data: ContractUpdate) {
    const db = await createTenantDb(this.tenantId);

    const updateData: any = {
      updatedAt: new Date(),
    };

    if (data.contractNumber) updateData.contractNumber = data.contractNumber;
    if (data.sgbType) updateData.sgbType = data.sgbType;
    if (data.endDate !== undefined) updateData.endDate = data.endDate;
    if (data.documentUrl !== undefined) updateData.documentUrl = data.documentUrl;
    if (data.status !== undefined) updateData.status = data.status;

    const result = await db
      .update(contracts)
      .set(updateData)
      .where(and(eq(contracts.id, id), eq(contracts.tenantId, this.tenantId)))
      .returning();

    return result[0];
  }

  async updateStatus(id: string, status: string) {
    const db = await createTenantDb(this.tenantId);

    const result = await db
      .update(contracts)
      .set({ status: status as any, updatedAt: new Date() })
      .where(and(eq(contracts.id, id), eq(contracts.tenantId, this.tenantId)))
      .returning();

    return result[0];
  }

  async addLeistung(contractId: string, leistungskomplexId: string, frequency: string) {
    const db = await createTenantDb(this.tenantId);

    const result = await db
      .insert(contractLeistungen)
      .values({
        tenantId: this.tenantId,
        contractId,
        leistungskomplexId,
        frequency: frequency as any,
        validFrom: new Date().toISOString().split("T")[0],
      } as any)
      .returning();

    return result[0];
  }

  async removeLeistung(contractId: string, leistungskomplexId: string) {
    const db = await createTenantDb(this.tenantId);

    await db
      .delete(contractLeistungen)
      .where(
        and(
          eq(contractLeistungen.contractId, contractId),
          eq(contractLeistungen.leistungskomplexId, leistungskomplexId),
          eq(contractLeistungen.tenantId, this.tenantId)
        )
      );

    return { success: true };
  }

  async getLeistungen(contractId: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.contractLeistungen.findMany({
      where: and(
        eq(contractLeistungen.contractId, contractId),
        eq(contractLeistungen.tenantId, this.tenantId)
      ),
    });
  }
}
