// @ts-nocheck
import { db } from "@aivio/db";
import {
  invoices,
  factoringAssignments,
  billingClaims,
  tenantConfig,
  type Invoice,
  type FactoringAssignment,
  eq,
  and,
  desc,
} from "@aivio/db";
import {
  nullFactoringConnector,
  type IFactoringConnector,
} from "./factoring-connector.js";

export const FACTORING_DAYS_OPTIONS = [2, 7, 14, 21, 30] as const;
export type FactoringDays = (typeof FACTORING_DAYS_OPTIONS)[number];
export type PaymentTermType = "standard" | "factoring";

export interface FactoringTermsResponse {
  availableTermTypes: PaymentTermType[];
  factoringDaysOptions: number[];
  tenantDefault: {
    paymentTermType: PaymentTermType | null;
    factoringDays: FactoringDays | null;
  };
}

export interface SetPaymentTermsInput {
  paymentTermType: PaymentTermType;
  factoringDays?: FactoringDays;
}

export interface SetPaymentTermsResult {
  invoice: Invoice;
  factoringAssignment: FactoringAssignment | null;
  tenantDefault: {
    paymentTermType: PaymentTermType;
    factoringDays: FactoringDays | null;
  };
}

export class FactoringService {
  private connector: IFactoringConnector;

  constructor(connector: IFactoringConnector = nullFactoringConnector) {
    this.connector = connector;
  }

  /** Returns available payment term options and the tenant's stored default. */
  async getFactoringTerms(tenantId: string): Promise<FactoringTermsResponse> {
    const [config] = await db
      .select({
        defaultPaymentTermType: tenantConfig.defaultPaymentTermType,
        defaultFactoringDays: tenantConfig.defaultFactoringDays,
      })
      .from(tenantConfig)
      .where(eq(tenantConfig.tenantId, tenantId));

    return {
      availableTermTypes: ["standard", "factoring"],
      factoringDaysOptions: [...FACTORING_DAYS_OPTIONS],
      tenantDefault: {
        paymentTermType:
          (config?.defaultPaymentTermType as PaymentTermType) ?? null,
        factoringDays: (config?.defaultFactoringDays as FactoringDays) ?? null,
      },
    };
  }

  /**
   * Sets payment terms on a billing claim's invoice.
   * Creates the invoice record if it does not yet exist.
   * For factoring: calls the connector and creates a factoring_assignment record.
   * Saves the chosen option as the tenant's new default.
   */
  async setPaymentTerms(
    tenantId: string,
    claimId: string,
    input: SetPaymentTermsInput,
  ): Promise<SetPaymentTermsResult> {
    const { paymentTermType, factoringDays } = input;

    if (paymentTermType === "factoring" && !factoringDays) {
      throw new Error(
        "factoringDays is required when paymentTermType is 'factoring'",
      );
    }
    if (
      paymentTermType === "factoring" &&
      factoringDays !== undefined &&
      !FACTORING_DAYS_OPTIONS.includes(factoringDays)
    ) {
      throw new Error(
        `factoringDays must be one of ${FACTORING_DAYS_OPTIONS.join(", ")}`,
      );
    }

    const [claim] = await db
      .select()
      .from(billingClaims)
      .where(
        and(
          eq(billingClaims.id, claimId),
          eq(billingClaims.tenantId, tenantId),
        ),
      );
    if (!claim) throw new Error(`Claim ${claimId} not found`);

    const dueDateDays =
      paymentTermType === "factoring" ? (factoringDays as number) : 30;

    // Find or create the invoice for this claim
    let [invoice] = await db
      .select()
      .from(invoices)
      .where(
        and(eq(invoices.claimId, claimId), eq(invoices.tenantId, tenantId)),
      );

    if (!invoice) {
      const invoiceNumber = await this.generateInvoiceNumber(tenantId);
      [invoice] = await db
        .insert(invoices)
        .values({
          tenantId,
          claimId,
          invoiceNumber,
          invoiceDate: new Date().toISOString().slice(0, 10),
          dueDateDays,
          totalCents: claim.totalCents,
          status: paymentTermType === "factoring" ? "factored" : "open",
        })
        .returning();
    } else {
      [invoice] = await db
        .update(invoices)
        .set({
          dueDateDays,
          status: paymentTermType === "factoring" ? "factored" : invoice.status,
          updatedAt: new Date(),
        })
        .where(
          and(eq(invoices.id, invoice.id), eq(invoices.tenantId, tenantId)),
        )
        .returning();
    }

    let assignment: FactoringAssignment | null = null;

    if (paymentTermType === "factoring") {
      const result = await this.connector.assignReceivable(
        invoice.id,
        invoice.totalCents,
        factoringDays as number,
      );

      [assignment] = await db
        .insert(factoringAssignments)
        .values({
          tenantId,
          invoiceId: invoice.id,
          providerName: result.providerName,
          paymentTermDays: result.paymentTermDays,
          feePercent: result.feePercent,
          feeCents: result.feeCents,
          expectedPayoutDate: result.expectedPayoutDate,
          status: "assigned",
        })
        .returning();

      [invoice] = await db
        .update(invoices)
        .set({ factoringAssignmentId: assignment.id, updatedAt: new Date() })
        .where(
          and(eq(invoices.id, invoice.id), eq(invoices.tenantId, tenantId)),
        )
        .returning();
    }

    // Persist tenant default
    await this.upsertTenantDefault(
      tenantId,
      paymentTermType,
      factoringDays ?? null,
    );

    return {
      invoice,
      factoringAssignment: assignment,
      tenantDefault: { paymentTermType, factoringDays: factoringDays ?? null },
    };
  }

  /** Directly creates a factoring assignment for an existing invoice. */
  async createAssignment(
    tenantId: string,
    invoiceId: string,
    paymentTermDays: FactoringDays,
  ): Promise<FactoringAssignment> {
    if (!FACTORING_DAYS_OPTIONS.includes(paymentTermDays)) {
      throw new Error(
        `paymentTermDays must be one of ${FACTORING_DAYS_OPTIONS.join(", ")}`,
      );
    }

    const [invoice] = await db
      .select()
      .from(invoices)
      .where(and(eq(invoices.id, invoiceId), eq(invoices.tenantId, tenantId)));
    if (!invoice) throw new Error(`Invoice ${invoiceId} not found`);

    if (invoice.factoringAssignmentId) {
      throw new Error(
        `Invoice ${invoiceId} already has a factoring assignment`,
      );
    }

    const result = await this.connector.assignReceivable(
      invoice.id,
      invoice.totalCents,
      paymentTermDays,
    );

    const [assignment] = await db
      .insert(factoringAssignments)
      .values({
        tenantId,
        invoiceId: invoice.id,
        providerName: result.providerName,
        paymentTermDays: result.paymentTermDays,
        feePercent: result.feePercent,
        feeCents: result.feeCents,
        expectedPayoutDate: result.expectedPayoutDate,
        status: "assigned",
      })
      .returning();

    await db
      .update(invoices)
      .set({
        factoringAssignmentId: assignment.id,
        status: "factored",
        updatedAt: new Date(),
      })
      .where(and(eq(invoices.id, invoice.id), eq(invoices.tenantId, tenantId)));

    return assignment;
  }

  /** Lists all factoring assignments for a tenant, most recent first. */
  async listAssignments(
    tenantId: string,
    filters?: { status?: string; limit?: number; offset?: number },
  ): Promise<FactoringAssignment[]> {
    const limit = filters?.limit ?? 100;
    const offset = filters?.offset ?? 0;

    let query = db
      .select()
      .from(factoringAssignments)
      .where(eq(factoringAssignments.tenantId, tenantId))
      .orderBy(desc(factoringAssignments.assignedAt))
      .limit(limit)
      .offset(offset);

    if (filters?.status) {
      query = query.where(
        and(
          eq(factoringAssignments.tenantId, tenantId),
          eq(factoringAssignments.status, filters.status as any),
        ),
      );
    }

    return query;
  }

  private async upsertTenantDefault(
    tenantId: string,
    paymentTermType: PaymentTermType,
    factoringDays: FactoringDays | null,
  ): Promise<void> {
    await db
      .insert(tenantConfig)
      .values({
        tenantId,
        defaultPaymentTermType: paymentTermType,
        defaultFactoringDays: factoringDays ?? undefined,
      })
      .onConflictDoUpdate({
        target: tenantConfig.tenantId,
        set: {
          defaultPaymentTermType: paymentTermType,
          defaultFactoringDays: factoringDays ?? undefined,
          updatedAt: new Date(),
        },
      });
  }

  private async generateInvoiceNumber(tenantId: string): Promise<string> {
    const [last] = await db
      .select({ invoiceNumber: invoices.invoiceNumber })
      .from(invoices)
      .where(eq(invoices.tenantId, tenantId))
      .orderBy(desc(invoices.createdAt))
      .limit(1);

    if (!last) {
      return `INV-${tenantId.slice(0, 8).toUpperCase()}-0001`;
    }

    const match = last.invoiceNumber.match(/(\d+)$/);
    const nextNum = match ? Number.parseInt(match[1], 10) + 1 : 1;
    const prefix = last.invoiceNumber.replace(/\d+$/, "");
    return `${prefix}${String(nextNum).padStart(4, "0")}`;
  }
}

export const factoringService = new FactoringService();
