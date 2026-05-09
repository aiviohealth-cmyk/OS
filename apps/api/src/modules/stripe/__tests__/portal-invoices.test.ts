import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  SubscriptionService,
  ForbiddenError,
} from "../services/subscription.js";

// Mock @aivio/db
vi.mock("@aivio/db", () => ({
  db: {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue([]),
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
  },
  tenants: {},
  eq: vi.fn(),
}));

// Mock Stripe client
const mockPortalSessionCreate = vi.fn();
const mockInvoicesList = vi.fn();
const mockInvoicesRetrieve = vi.fn();

vi.mock("../services/stripe-client.js", () => ({
  getStripeClient: () => ({
    billingPortal: { sessions: { create: mockPortalSessionCreate } },
    invoices: { list: mockInvoicesList, retrieve: mockInvoicesRetrieve },
    customers: { create: vi.fn().mockResolvedValue({ id: "cus_existing" }) },
  }),
}));

import { db } from "@aivio/db";

const TENANT_ID = "tenant-abc";
const CUSTOMER_ID = "cus_existing";

function mockTenantWithCustomer() {
  (db as any).limit = vi
    .fn()
    .mockResolvedValue([
      {
        id: TENANT_ID,
        name: "Pflegedienst GmbH",
        stripeCustomerId: CUSTOMER_ID,
      },
    ]);
}

function makeStripeInvoice(overrides: Record<string, unknown> = {}) {
  return {
    id: "in_1",
    number: "INV-0001",
    status: "paid",
    amount_due: 4900,
    amount_paid: 4900,
    currency: "eur",
    period_start: 1714000000,
    period_end: 1716678400,
    hosted_invoice_url: "https://invoice.stripe.com/i/in_1",
    invoice_pdf: "https://pay.stripe.com/invoice/in_1/pdf",
    created: 1714000000,
    ...overrides,
  };
}

describe("SubscriptionService.createPortalSession", () => {
  let svc: SubscriptionService;

  beforeEach(() => {
    vi.clearAllMocks();
    svc = new SubscriptionService();
    mockTenantWithCustomer();
  });

  it("returns portal session URL", async () => {
    mockPortalSessionCreate.mockResolvedValue({
      url: "https://billing.stripe.com/session/abc",
    });

    const result = await svc.createPortalSession(
      TENANT_ID,
      "https://app.aivio.de/billing",
    );

    expect(mockPortalSessionCreate).toHaveBeenCalledWith({
      customer: CUSTOMER_ID,
      return_url: "https://app.aivio.de/billing",
    });
    expect(result).toEqual({ url: "https://billing.stripe.com/session/abc" });
  });

  it("propagates Stripe errors", async () => {
    mockPortalSessionCreate.mockRejectedValue(new Error("Stripe error"));
    await expect(
      svc.createPortalSession(TENANT_ID, "https://app.aivio.de/billing"),
    ).rejects.toThrow("Stripe error");
  });
});

describe("SubscriptionService.listInvoices", () => {
  let svc: SubscriptionService;

  beforeEach(() => {
    vi.clearAllMocks();
    svc = new SubscriptionService();
    mockTenantWithCustomer();
  });

  it("returns mapped invoice list", async () => {
    mockInvoicesList.mockResolvedValue({ data: [makeStripeInvoice()] });

    const result = await svc.listInvoices(TENANT_ID);

    expect(mockInvoicesList).toHaveBeenCalledWith({
      customer: CUSTOMER_ID,
      limit: 24,
    });
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: "in_1",
      number: "INV-0001",
      status: "paid",
      amountDue: 4900,
      amountPaid: 4900,
      currency: "eur",
      hostedInvoiceUrl: "https://invoice.stripe.com/i/in_1",
      invoicePdfUrl: "https://pay.stripe.com/invoice/in_1/pdf",
    });
  });

  it("handles invoices with null optional fields", async () => {
    mockInvoicesList.mockResolvedValue({
      data: [
        makeStripeInvoice({
          number: null,
          hosted_invoice_url: null,
          invoice_pdf: null,
        }),
      ],
    });

    const result = await svc.listInvoices(TENANT_ID);
    expect(result[0].number).toBeNull();
    expect(result[0].hostedInvoiceUrl).toBeNull();
    expect(result[0].invoicePdfUrl).toBeNull();
  });

  it("returns empty array when no invoices", async () => {
    mockInvoicesList.mockResolvedValue({ data: [] });
    const result = await svc.listInvoices(TENANT_ID);
    expect(result).toEqual([]);
  });
});

describe("SubscriptionService.getInvoicePdfUrl", () => {
  let svc: SubscriptionService;

  beforeEach(() => {
    vi.clearAllMocks();
    svc = new SubscriptionService();
    mockTenantWithCustomer();
  });

  it("returns PDF URL when invoice belongs to tenant's customer", async () => {
    mockInvoicesRetrieve.mockResolvedValue(
      makeStripeInvoice({ customer: CUSTOMER_ID }),
    );

    const url = await svc.getInvoicePdfUrl(TENANT_ID, "in_1");
    expect(url).toBe("https://pay.stripe.com/invoice/in_1/pdf");
    expect(mockInvoicesRetrieve).toHaveBeenCalledWith("in_1");
  });

  it("throws ForbiddenError when invoice belongs to a different customer", async () => {
    mockInvoicesRetrieve.mockResolvedValue(
      makeStripeInvoice({
        customer: "cus_other",
        invoice_pdf: "https://pay.stripe.com/invoice/other/pdf",
      }),
    );

    await expect(svc.getInvoicePdfUrl(TENANT_ID, "in_other")).rejects.toThrow(
      ForbiddenError,
    );
  });

  it("throws when invoice has no PDF URL", async () => {
    mockInvoicesRetrieve.mockResolvedValue(
      makeStripeInvoice({ customer: CUSTOMER_ID, invoice_pdf: null }),
    );

    await expect(svc.getInvoicePdfUrl(TENANT_ID, "in_1")).rejects.toThrow(
      "Invoice PDF not available",
    );
  });
});
