import {
  type TenantId,
  createTenantDb,
  tenantVollkostensaetze,
  qualifications,
  tenants,
} from "@orai/db";
import { and, eq, isNull } from "@orai/db";

/**
 * Normalizes legacy 3-letter Bundesland codes to ISO-2 codes.
 * Legacy codes: NRW, HES, BAY, SAC, ANH, BAD, etc.
 * ISO-2 codes: NW, HE, BY, SN, ST, BW, etc.
 */
function normalizeBundeslandCode(raw: string): string {
  const MAP: Record<string, string> = {
    NRW: "NW", // Nordrhein-Westfalen
    HES: "HE", // Hessen
    BAY: "BY", // Bayern
    SAC: "SN", // Sachsen
    ANH: "ST", // Sachsen-Anhalt
    BAD: "BW", // Baden-Württemberg
    NDS: "NI", // Niedersachsen
    THU: "TH", // Thüringen
    BRG: "BB", // Brandenburg
    MEP: "MV", // Mecklenburg-Vorpommern
    RPF: "RP", // Rheinland-Pfalz
    SAAR: "SL", // Saarland
    SH: "SH", // Schleswig-Holstein (already ISO-2)
    HH: "HH", // Hamburg (already ISO-2)
    HB: "HB", // Bremen (already ISO-2)
    BE: "BE", // Berlin (already ISO-2)
  };

  const upper = raw.toUpperCase();
  return MAP[upper] || raw;
}

export interface Vollkostensatz {
  id: string;
  qualificationId: string;
  qualificationName: string;
  rateEurPerHour: number;
  gueltigAb: Date;
  gueltigBis: Date | null;
  isDefault: boolean;
}

export interface CreateVollkostensatzData {
  qualificationId: string;
  rateEurPerHour: number;
  gueltigAb: string;
  gueltigBis?: string | null;
}

export interface UpdateVollkostensatzData {
  rateEurPerHour?: number;
  gueltigAb?: string;
  gueltigBis?: string | null;
}

export class TenantVollkostensaetzeService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async list(): Promise<Vollkostensatz[]> {
    const db = await createTenantDb(this.tenantId);

    const tenant = await db.query.tenants.findFirst({
      where: eq(tenants.id, this.tenantId),
    });

    if (!tenant) {
      throw new Error("Tenant not found");
    }

    const normalizedBundesland = normalizeBundeslandCode(tenant.bundesland || "") as any;

    const allQualifications = await db
      .select()
      .from(qualifications)
      .where(eq(qualifications.bundesland, normalizedBundesland));

    const tenantRates = await db
      .select()
      .from(tenantVollkostensaetze)
      .where(
        and(
          eq(tenantVollkostensaetze.tenantId, this.tenantId),
          isNull(tenantVollkostensaetze.gueltigBis)
        )
      );

    const result: Vollkostensatz[] = [];

    for (const qual of allQualifications) {
      const tenantRate = tenantRates.find((rate) => rate.qualificationId === qual.id);

      if (tenantRate) {
        result.push({
          id: tenantRate.id,
          qualificationId: qual.id,
          qualificationName: qual.name,
          rateEurPerHour: tenantRate.rateEurPerHour as unknown as number,
          gueltigAb: tenantRate.gueltigAb,
          gueltigBis: tenantRate.gueltigBis,
          isDefault: false,
        });
      } else {
        result.push({
          id: qual.id,
          qualificationId: qual.id,
          qualificationName: qual.name,
          rateEurPerHour: (qual.recommendedVollkostensatzEurPerHour as unknown as number) || 0,
          gueltigAb: new Date(),
          gueltigBis: null,
          isDefault: true,
        });
      }
    }

    return result;
  }

  async create(data: CreateVollkostensatzData) {
    const db = await createTenantDb(this.tenantId);

    const existing = await db
      .select()
      .from(tenantVollkostensaetze)
      .where(
        and(
          eq(tenantVollkostensaetze.tenantId, this.tenantId),
          eq(tenantVollkostensaetze.qualificationId, data.qualificationId),
          isNull(tenantVollkostensaetze.gueltigBis)
        )
      );

    if (existing.length > 0) {
      throw new Error("Vollkostensatz already exists for this qualification");
    }

    const [result] = await db
      .insert(tenantVollkostensaetze)
      .values({
        tenantId: this.tenantId,
        qualificationId: data.qualificationId,
        rateEurPerHour: data.rateEurPerHour,
        gueltigAb: new Date(data.gueltigAb),
        gueltigBis: data.gueltigBis ? new Date(data.gueltigBis) : null,
      } as any)
      .returning();

    return result;
  }

  async update(id: string, data: UpdateVollkostensatzData) {
    const db = await createTenantDb(this.tenantId);

    const updates: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (data.rateEurPerHour !== undefined) {
      updates.rateEurPerHour = data.rateEurPerHour;
    }

    if (data.gueltigAb !== undefined) {
      updates.gueltigAb = new Date(data.gueltigAb);
    }

    if (data.gueltigBis !== undefined) {
      updates.gueltigBis = data.gueltigBis ? new Date(data.gueltigBis) : null;
    }

    const [result] = await db
      .update(tenantVollkostensaetze)
      .set(updates as any)
      .where(
        and(eq(tenantVollkostensaetze.id, id), eq(tenantVollkostensaetze.tenantId, this.tenantId))
      )
      .returning();

    return result ?? null;
  }

  async delete(id: string) {
    const db = await createTenantDb(this.tenantId);

    const [deleted] = await db
      .delete(tenantVollkostensaetze)
      .where(
        and(eq(tenantVollkostensaetze.id, id), eq(tenantVollkostensaetze.tenantId, this.tenantId))
      )
      .returning();

    return deleted ?? null;
  }

  async reset(id: string) {
    return this.delete(id);
  }
}
