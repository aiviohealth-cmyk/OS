// @ts-nocheck
import { db } from "@aivio/db";
import {
  leistungsnachweise,
  leistungsnachweisItems,
  serviceRecords,
  type Leistungsnachweis,
  NewLeistungsnachweis,
  type LeistungsnachweisItem,
} from "@aivio/db";
import { eq, and, isNull, desc, gte, lte } from "@aivio/db";
import { SignaturesService } from "./signatures.js";

type LeistungsnachweisWithItems = Leistungsnachweis & {
  items: LeistungsnachweisItem[];
};

type ListFilters = {
  patientId?: string;
  staffId?: string;
  dateFrom?: string;
  dateTo?: string;
  status?: string;
  limit?: number;
  offset?: number;
};

type GenerateInput = {
  pflegevertragId: string;
  staffId: string;
  serviceDate: string;
  visitId?: string;
  items: {
    pflegevertragLeistungId?: string;
    leistungskomplexId?: string;
    description: string;
    quantity: number;
    performedAt: string;
  }[];
};

type SignInput = {
  signerName: string;
  signerRole: "patient" | "guardian" | "staff" | "supervisor";
  signatureData: string;
};

export class LeistungsnachweisService {
  constructor(private tenantId: string) {}

  async list(filters: ListFilters = {}): Promise<Leistungsnachweis[]> {
    // TODO: apply date range and other filters
    return db
      .select()
      .from(leistungsnachweise)
      .where(
        and(
          eq(leistungsnachweise.tenantId, this.tenantId),
          isNull(leistungsnachweise.deletedAt),
        ),
      )
      .orderBy(desc(leistungsnachweise.serviceDate))
      .limit(filters.limit ?? 50)
      .offset(filters.offset ?? 0);
  }

  async getWithItems(id: string): Promise<LeistungsnachweisWithItems | null> {
    const [ln] = await db
      .select()
      .from(leistungsnachweise)
      .where(
        and(
          eq(leistungsnachweise.id, id),
          eq(leistungsnachweise.tenantId, this.tenantId),
          isNull(leistungsnachweise.deletedAt),
        ),
      );

    if (!ln) return null;

    const items = await db
      .select()
      .from(leistungsnachweisItems)
      .where(eq(leistungsnachweisItems.leistungsnachweisId, id));

    return { ...ln, items };
  }

  async generate(input: GenerateInput): Promise<LeistungsnachweisWithItems> {
    const [ln] = await db
      .insert(leistungsnachweise)
      .values({
        tenantId: this.tenantId,
        pflegevertragId: input.pflegevertragId,
        // patientId will be fetched from pflegevertrag — TODO: BackendEngineer to join
        patientId: "TODO",
        staffId: input.staffId,
        serviceDate: input.serviceDate,
        visitId: input.visitId,
        status: "pending",
      })
      .returning();

    const items = await db
      .insert(leistungsnachweisItems)
      .values(
        input.items.map((item) => ({
          tenantId: this.tenantId,
          leistungsnachweisId: ln.id,
          pflegevertragLeistungId: item.pflegevertragLeistungId,
          leistungskomplexId: item.leistungskomplexId,
          description: item.description,
          quantity: item.quantity,
          performedAt: new Date(item.performedAt),
        })),
      )
      .returning();

    return { ...ln, items };
  }

  async sign(
    id: string,
    input: SignInput,
    ipAddress?: string,
  ): Promise<Leistungsnachweis> {
    const sigSvc = new SignaturesService(this.tenantId);
    await sigSvc.create(
      { documentType: "leistungsnachweis", documentId: id, ...input },
      undefined,
      ipAddress,
    );

    // Transition to signed when staff signs
    const [updated] = await db
      .update(leistungsnachweise)
      .set({ status: "signed", updatedAt: new Date() })
      .where(
        and(
          eq(leistungsnachweise.id, id),
          eq(leistungsnachweise.tenantId, this.tenantId),
        ),
      )
      .returning();

    // TODO: BackendEngineer to implement billing integration:
    // create billing service_records for each LN item and set billingServiceRecordId

    return updated;
  }
}
