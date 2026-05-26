import { type HkpVerordnung, type TenantId, and, db, eq, hkpVerordnungen } from "@aivio/db";

export class HkpVerordnungService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async findByPatientId(patientId: string): Promise<HkpVerordnung[]> {
    return db
      .select()
      .from(hkpVerordnungen)
      .where(
        and(eq(hkpVerordnungen.patientId, patientId), eq(hkpVerordnungen.tenantId, this.tenantId))
      )
      .orderBy(hkpVerordnungen.verordnungsdatum);
  }

  async findById(id: string): Promise<HkpVerordnung | undefined> {
    const result = await db
      .select()
      .from(hkpVerordnungen)
      .where(and(eq(hkpVerordnungen.id, id), eq(hkpVerordnungen.tenantId, this.tenantId)))
      .limit(1);
    return result[0];
  }

  async create(data: {
    patientId: string;
    arztId?: string;
    verordnungsdatum: string;
    icd10Codes?: string[];
    laufzeitVon: string;
    laufzeitBis: string;
    leistungsart: string;
    genehmigungStatus?: string;
    genehmigungDatum?: string;
    notizen?: string;
  }): Promise<HkpVerordnung> {
    const result = await db
      .insert(hkpVerordnungen)
      .values({
        patientId: data.patientId,
        tenantId: this.tenantId,
        arztId: data.arztId,
        verordnungsdatum: new Date(data.verordnungsdatum),
        icd10Codes: data.icd10Codes || [],
        laufzeitVon: new Date(data.laufzeitVon),
        laufzeitBis: new Date(data.laufzeitBis),
        leistungsart: data.leistungsart,
        genehmigungStatus: (data.genehmigungStatus || "ausstehend") as
          | "ausstehend"
          | "genehmigt"
          | "abgelehnt",
        genehmigungDatum: data.genehmigungDatum ? new Date(data.genehmigungDatum) : undefined,
        notizen: data.notizen,
      })
      .returning();
    return result[0];
  }

  async update(
    id: string,
    data: {
      arztId?: string;
      verordnungsdatum?: string;
      icd10Codes?: string[];
      laufzeitVon?: string;
      laufzeitBis?: string;
      leistungsart?: string;
      genehmigungStatus?: string;
      genehmigungDatum?: string;
      notizen?: string;
    }
  ): Promise<HkpVerordnung> {
    const result = await db
      .update(hkpVerordnungen)
      .set({
        ...(data.arztId !== undefined && { arztId: data.arztId }),
        ...(data.verordnungsdatum !== undefined && {
          verordnungsdatum: new Date(data.verordnungsdatum),
        }),
        ...(data.icd10Codes !== undefined && { icd10Codes: data.icd10Codes }),
        ...(data.laufzeitVon !== undefined && {
          laufzeitVon: new Date(data.laufzeitVon),
        }),
        ...(data.laufzeitBis !== undefined && {
          laufzeitBis: new Date(data.laufzeitBis),
        }),
        ...(data.leistungsart !== undefined && {
          leistungsart: data.leistungsart,
        }),
        ...(data.genehmigungStatus !== undefined && {
          genehmigungStatus: data.genehmigungStatus as "ausstehend" | "genehmigt" | "abgelehnt",
        }),
        ...(data.genehmigungDatum !== undefined && {
          genehmigungDatum: data.genehmigungDatum ? new Date(data.genehmigungDatum) : null,
        }),
        ...(data.notizen !== undefined && { notizen: data.notizen }),
        updatedAt: new Date(),
      })
      .where(and(eq(hkpVerordnungen.id, id), eq(hkpVerordnungen.tenantId, this.tenantId)))
      .returning();
    if (!result[0]) {
      throw new Error("HKP-Verordnung not found");
    }
    return result[0];
  }
}
