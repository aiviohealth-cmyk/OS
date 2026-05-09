// @ts-nocheck
import { db } from "@aivio/db";
import {
  pflegevertraege,
  pflegevertragLeistungen,
  estimates,
  estimateItems,
  type Pflegevertrag,
  type NewPflegevertrag,
  type PflegevertragLeistung,
} from "@aivio/db";
import { eq, and, isNull, desc } from "@aivio/db";
import { SignaturesService } from "./signatures.js";

type PflegevertragWithLeistungen = Pflegevertrag & {
  leistungen: PflegevertragLeistung[];
};

type ListFilters = {
  patientId?: string;
  status?: string;
  limit?: number;
  offset?: number;
};

type CreateFromEstimateInput = {
  validFrom: string;
  validTo?: string;
  careGoals?: string;
  specialRequirements?: string;
  paymentTerms?: string;
};

type SignInput = {
  signerName: string;
  signerRole: "patient" | "guardian" | "staff" | "supervisor";
  signatureData: string;
};

export class PflegevertragService {
  constructor(private tenantId: string) {}

  async list(filters: ListFilters = {}): Promise<Pflegevertrag[]> {
    // TODO: apply filters
    return db
      .select()
      .from(pflegevertraege)
      .where(
        and(
          eq(pflegevertraege.tenantId, this.tenantId),
          isNull(pflegevertraege.deletedAt),
        ),
      )
      .orderBy(desc(pflegevertraege.createdAt))
      .limit(filters.limit ?? 50)
      .offset(filters.offset ?? 0);
  }

  async getWithLeistungen(
    id: string,
  ): Promise<PflegevertragWithLeistungen | null> {
    const [contract] = await db
      .select()
      .from(pflegevertraege)
      .where(
        and(
          eq(pflegevertraege.id, id),
          eq(pflegevertraege.tenantId, this.tenantId),
          isNull(pflegevertraege.deletedAt),
        ),
      );

    if (!contract) return null;

    const leistungen = await db
      .select()
      .from(pflegevertragLeistungen)
      .where(eq(pflegevertragLeistungen.pflegevertragId, id));

    return { ...contract, leistungen };
  }

  async createFromEstimate(
    estimateId: string,
    input: CreateFromEstimateInput,
  ): Promise<PflegevertragWithLeistungen> {
    const [estimate] = await db
      .select()
      .from(estimates)
      .where(
        and(
          eq(estimates.id, estimateId),
          eq(estimates.tenantId, this.tenantId),
        ),
      );

    if (!estimate) throw new Error("Estimate not found");
    if (estimate.status !== "accepted")
      throw new Error("Estimate must be accepted before generating a contract");

    const items = await db
      .select()
      .from(estimateItems)
      .where(eq(estimateItems.estimateId, estimateId));

    const contractNumber = await this.nextContractNumber();

    const [contract] = await db
      .insert(pflegevertraege)
      .values({
        tenantId: this.tenantId,
        patientId: estimate.patientId,
        estimateId,
        contractNumber,
        leistungsart: estimate.leistungsart,
        status: "draft",
        validFrom: input.validFrom,
        validTo: input.validTo,
        careGoals: input.careGoals,
        specialRequirements: input.specialRequirements,
        paymentTerms: input.paymentTerms,
      })
      .returning();

    const leistungen = items.length
      ? await db
          .insert(pflegevertragLeistungen)
          .values(
            items.map((item) => ({
              tenantId: this.tenantId,
              pflegevertragId: contract.id,
              estimateItemId: item.id,
              leistungskomplexId: item.leistungskomplexId,
              description: item.description,
              unit: item.unit,
              frequency: item.frequency,
              unitsPerPeriod: item.unitsPerPeriod,
              priceCents: item.priceCents,
            })),
          )
          .returning()
      : [];

    return { ...contract, leistungen };
  }

  async update(
    id: string,
    data: Partial<
      Pick<
        NewPflegevertrag,
        | "validFrom"
        | "validTo"
        | "careGoals"
        | "specialRequirements"
        | "paymentTerms"
      >
    >,
  ): Promise<Pflegevertrag | null> {
    const [updated] = await db
      .update(pflegevertraege)
      .set({ ...data, updatedAt: new Date() })
      .where(
        and(
          eq(pflegevertraege.id, id),
          eq(pflegevertraege.tenantId, this.tenantId),
          isNull(pflegevertraege.deletedAt),
        ),
      )
      .returning();
    return updated ?? null;
  }

  async sign(
    id: string,
    input: SignInput,
    ipAddress?: string,
  ): Promise<Pflegevertrag> {
    const sigSvc = new SignaturesService(this.tenantId);
    await sigSvc.create(
      { documentType: "pflegevertrag", documentId: id, ...input },
      undefined,
      ipAddress,
    );

    const now = new Date();
    const patch =
      input.signerRole === "patient" || input.signerRole === "guardian"
        ? { signedByPatientAt: now }
        : { signedByStaffAt: now };

    const [updated] = await db
      .update(pflegevertraege)
      .set({ ...patch, updatedAt: now })
      .where(
        and(
          eq(pflegevertraege.id, id),
          eq(pflegevertraege.tenantId, this.tenantId),
        ),
      )
      .returning();

    // Activate contract when both patient and staff have signed
    if (
      updated.signedByPatientAt &&
      updated.signedByStaffAt &&
      updated.status === "draft"
    ) {
      const [activated] = await db
        .update(pflegevertraege)
        .set({ status: "active", updatedAt: new Date() })
        .where(eq(pflegevertraege.id, id))
        .returning();
      return activated;
    }

    return updated;
  }

  async generateTours(id: string): Promise<{ generated: number }> {
    // TODO: call ToursIntegrationService to create recurring visits from pflegevertrag_leistungen
    // Placeholder — BackendEngineer to implement when tours module is accessible
    const leistungen = await db
      .select()
      .from(pflegevertragLeistungen)
      .where(eq(pflegevertragLeistungen.pflegevertragId, id));
    return { generated: leistungen.length };
  }

  private async nextContractNumber(): Promise<string> {
    // TODO: implement tenant-scoped sequence (e.g. PV-2026-0001)
    const year = new Date().getFullYear();
    const count = await db.$count(
      pflegevertraege,
      eq(pflegevertraege.tenantId, this.tenantId),
    );
    return `PV-${year}-${String(count + 1).padStart(4, "0")}`;
  }
}
