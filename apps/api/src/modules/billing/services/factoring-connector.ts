export interface FactoringAssignmentResult {
  externalId: string | null;
  providerName: string;
  paymentTermDays: number;
  feePercent: string;
  feeCents: number;
  expectedPayoutDate: string; // ISO date
}

export type FactoringStatusResult = "assigned" | "paid_out" | "returned";

export interface IFactoringConnector {
  /** Submit a receivable to the factoring provider and return the assignment details. */
  assignReceivable(
    invoiceId: string,
    totalCents: number,
    paymentTermDays: number,
  ): Promise<FactoringAssignmentResult>;

  /** Poll the provider for the current status of an assignment. */
  getAssignmentStatus(externalId: string): Promise<FactoringStatusResult>;
}

/**
 * Null implementation used when no external factoring provider is configured.
 * Records the intent in the DB without making any API calls.
 * The actual receivable transfer happens manually outside AIvio.
 */
export class NullFactoringConnector implements IFactoringConnector {
  private readonly DEFAULT_FEE_PERCENT = "0.00";

  async assignReceivable(
    invoiceId: string,
    totalCents: number,
    paymentTermDays: number,
  ): Promise<FactoringAssignmentResult> {
    const expectedPayoutDate = new Date();
    expectedPayoutDate.setDate(expectedPayoutDate.getDate() + paymentTermDays);

    return {
      externalId: null,
      providerName: "manual",
      paymentTermDays,
      feePercent: this.DEFAULT_FEE_PERCENT,
      feeCents: 0,
      expectedPayoutDate: expectedPayoutDate.toISOString().slice(0, 10),
    };
  }

  async getAssignmentStatus(
    _externalId: string,
  ): Promise<FactoringStatusResult> {
    return "assigned";
  }
}

export const nullFactoringConnector = new NullFactoringConnector();
