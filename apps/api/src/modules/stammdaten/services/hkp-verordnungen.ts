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
        verordnungsdatum: data.verordnungsdatum,
        icd10Codes: data.icd10Codes || [],
        laufzeitVon: data.laufzeitVon,
        laufzeitBis: data.laufzeitBis,
        leistungsart: data.leistungsart,
        genehmigungStatus: data.genehmigungStatus || "ausstehend",
        genehmigungDatum: data.genehmigungDatum,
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
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(hkpVerordnungen.id, id), eq(hkpVerordnungen.tenantId, this.tenantId)))
      .returning();
    if (!result[0]) {
      throw new Error("HKP-Verordnung not found");
    }
    return result[0];
  }
}
