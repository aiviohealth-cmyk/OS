import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  db,
  asTenantId,
  tenants,
  patients,
  kostentraeger,
  billingClaims,
  billingPeriods,
  invoices,
  factoringAssignments,
  tenantConfig,
  eq,
  and,
  inArray,
} from "@aivio/db";
import type { TenantId } from "@aivio/db";
import {
  FactoringService,
  FACTORING_DAYS_OPTIONS,
} from "../services/factoring.js";
import { NullFactoringConnector } from "../services/factoring-connector.js";

// ─── Unit: NullFactoringConnector ────────────────────────────────────────────

describe("NullFactoringConnector", () => {
  const connector = new NullFactoringConnector();

  it("assigns receivable and returns manual provider with zero fee", async () => {
    const result = await connector.assignReceivable("invoice-1", 50000, 7);
    expect(result.externalId).toBeNull();
    expect(result.providerName).toBe("manual");
    expect(result.paymentTermDays).toBe(7);
    expect(result.feePercent).toBe("0.00");
    expect(result.feeCents).toBe(0);
    expect(result.expectedPayoutDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("sets expectedPayoutDate N days from today", async () => {
    const before = new Date();
    const result = await connector.assignReceivable("invoice-x", 10000, 14);
    const payout = new Date(result.expectedPayoutDate);
    const diff = Math.round(
      (payout.getTime() - before.getTime()) / (1000 * 60 * 60 * 24),
    );
    expect(diff).toBeGreaterThanOrEqual(13);
    expect(diff).toBeLessThanOrEqual(15);
  });

  it("getAssignmentStatus always returns 'assigned' for NullConnector", async () => {
    const status = await connector.getAssignmentStatus("any-external-id");
    expect(status).toBe("assigned");
  });
});

// ─── Integration: FactoringService ───────────────────────────────────────────

let TENANT_ID: TenantId;
let PATIENT_ID: string;
let KT_ID: string;
let PERIOD_ID: string;
let CLAIM_ID: string;

const service = new FactoringService(new NullFactoringConnector());

async function makeClaim(totalCents = 20000): Promise<string> {
  const [claim] = await db
    .insert(billingClaims)
    .values({
      tenantId: TENANT_ID,
      patientId: PATIENT_ID,
      billingPeriodId: PERIOD_ID,
      kostentraegerIk: "123456789",
      kostentraegerName: "Test Kasse Factoring",
      totalCents,
      status: "validated",
    })
    .returning();
  return claim!.id;
}

describe("FactoringService (integration)", () => {
  beforeAll(async () => {
    const uniqueSuffix = Date.now().toString(36);
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Pflegedienst Factoring",
        slug: `test-factoring-${uniqueSuffix}`,
        bundesland: "NRW",
        ikNummer: "7777777777",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);

    const [kt] = await db
      .insert(kostentraeger)
      .values({
        tenantId: TENANT_ID,
        name: "Test Kasse",
        type: "pflegekasse",
        ikNummer: "123456789",
      })
      .returning();
    KT_ID = kt!.id;

    const [patient] = await db
      .insert(patients)
      .values({
        tenantId: TENANT_ID,
        firstName: "Anna",
        lastName: "Musterfrau",
        dateOfBirth: "1950-06-15",
        gender: "female",
        pflegeGrad: "pg3",
        kostentraegerId: KT_ID,
        street: "Hauptstraße",
        houseNumber: "10",
        postalCode: "40210",
        city: "Düsseldorf",
      })
      .returning();
    PATIENT_ID = patient!.id;

    const [period] = await db
      .insert(billingPeriods)
      .values({ tenantId: TENANT_ID, year: 2026, month: 5, status: "open" })
      .returning();
    PERIOD_ID = period!.id;

    CLAIM_ID = await makeClaim();
  });

  afterAll(async () => {
    if (!TENANT_ID) return;

    // Cleanup in dependency order
    const invoiceIds = await db
      .select({ id: invoices.id })
      .from(invoices)
      .where(eq(invoices.tenantId, TENANT_ID))
      .then((rows) => rows.map((r) => r.id));

    if (invoiceIds.length > 0) {
      await db
        .delete(factoringAssignments)
        .where(inArray(factoringAssignments.invoiceId, invoiceIds));
      await db
        .update(invoices)
        .set({ factoringAssignmentId: null })
        .where(eq(invoices.tenantId, TENANT_ID));
      await db.delete(invoices).where(eq(invoices.tenantId, TENANT_ID));
    }

    await db.delete(billingClaims).where(eq(billingClaims.tenantId, TENANT_ID));
    await db.delete(tenantConfig).where(eq(tenantConfig.tenantId, TENANT_ID));
    await db.delete(patients).where(eq(patients.tenantId, TENANT_ID));
    await db.delete(kostentraeger).where(eq(kostentraeger.tenantId, TENANT_ID));
    await db
      .delete(billingPeriods)
      .where(eq(billingPeriods.tenantId, TENANT_ID));
    await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
  });

  describe("getFactoringTerms", () => {
    it("returns all available term types and factoring day options", async () => {
      const terms = await service.getFactoringTerms(TENANT_ID);
      expect(terms.availableTermTypes).toContain("standard");
      expect(terms.availableTermTypes).toContain("factoring");
      expect(terms.factoringDaysOptions).toEqual([...FACTORING_DAYS_OPTIONS]);
    });

    it("returns null defaults when no preference has been saved", async () => {
      const terms = await service.getFactoringTerms(TENANT_ID);
      expect(terms.tenantDefault.paymentTermType).toBeNull();
      expect(terms.tenantDefault.factoringDays).toBeNull();
    });
  });

  describe("setPaymentTerms — standard", () => {
    it("creates an invoice with 30-day due date and open status", async () => {
      const claimId = await makeClaim();
      const result = await service.setPaymentTerms(TENANT_ID, claimId, {
        paymentTermType: "standard",
      });

      expect(result.invoice.claimId).toBe(claimId);
      expect(result.invoice.dueDateDays).toBe(30);
      expect(result.invoice.status).toBe("open");
      expect(result.factoringAssignment).toBeNull();
    });

    it("saves standard as tenant default", async () => {
      const claimId = await makeClaim();
      await service.setPaymentTerms(TENANT_ID, claimId, {
        paymentTermType: "standard",
      });

      const terms = await service.getFactoringTerms(TENANT_ID);
      expect(terms.tenantDefault.paymentTermType).toBe("standard");
    });

    it("updates an existing invoice's dueDateDays", async () => {
      const claimId = await makeClaim();
      await service.setPaymentTerms(TENANT_ID, claimId, {
        paymentTermType: "standard",
      });
      const result2 = await service.setPaymentTerms(TENANT_ID, claimId, {
        paymentTermType: "standard",
      });
      // Should update not create a second invoice
      expect(result2.invoice.claimId).toBe(claimId);
      const all = await db
        .select()
        .from(invoices)
        .where(
          and(eq(invoices.claimId, claimId), eq(invoices.tenantId, TENANT_ID)),
        );
      expect(all).toHaveLength(1);
    });
  });

  describe("setPaymentTerms — factoring", () => {
    it("creates invoice with factoring due date, factored status, and assignment", async () => {
      const claimId = await makeClaim();
      const result = await service.setPaymentTerms(TENANT_ID, claimId, {
        paymentTermType: "factoring",
        factoringDays: 7,
      });

      expect(result.invoice.dueDateDays).toBe(7);
      expect(result.invoice.status).toBe("factored");
      expect(result.factoringAssignment).not.toBeNull();
      expect(result.factoringAssignment!.paymentTermDays).toBe(7);
      expect(result.factoringAssignment!.providerName).toBe("manual");
      expect(result.invoice.factoringAssignmentId).toBe(
        result.factoringAssignment!.id,
      );
    });

    it("saves factoring + days as tenant default", async () => {
      const claimId = await makeClaim();
      await service.setPaymentTerms(TENANT_ID, claimId, {
        paymentTermType: "factoring",
        factoringDays: 14,
      });

      const terms = await service.getFactoringTerms(TENANT_ID);
      expect(terms.tenantDefault.paymentTermType).toBe("factoring");
      expect(terms.tenantDefault.factoringDays).toBe(14);
    });

    it("throws when factoringDays is missing for factoring type", async () => {
      const claimId = await makeClaim();
      await expect(
        service.setPaymentTerms(TENANT_ID, claimId, {
          paymentTermType: "factoring",
        }),
      ).rejects.toThrow("factoringDays is required");
    });

    it("throws when factoringDays is not in allowed set", async () => {
      const claimId = await makeClaim();
      await expect(
        service.setPaymentTerms(TENANT_ID, claimId, {
          paymentTermType: "factoring",
          factoringDays: 10 as any,
        }),
      ).rejects.toThrow("factoringDays must be one of");
    });

    it("throws when claim is not found", async () => {
      await expect(
        service.setPaymentTerms(
          TENANT_ID,
          "00000000-0000-0000-0000-000000000000",
          {
            paymentTermType: "standard",
          },
        ),
      ).rejects.toThrow("not found");
    });
  });

  describe("createAssignment", () => {
    it("creates a factoring assignment for an existing invoice", async () => {
      const claimId = await makeClaim();
      // First create an invoice via standard payment terms
      await service.setPaymentTerms(TENANT_ID, claimId, {
        paymentTermType: "standard",
      });
      const [inv] = await db
        .select()
        .from(invoices)
        .where(
          and(eq(invoices.claimId, claimId), eq(invoices.tenantId, TENANT_ID)),
        );

      const assignment = await service.createAssignment(TENANT_ID, inv!.id, 21);
      expect(assignment.invoiceId).toBe(inv!.id);
      expect(assignment.paymentTermDays).toBe(21);
      expect(assignment.status).toBe("assigned");
    });

    it("throws when invoice is not found", async () => {
      await expect(
        service.createAssignment(
          TENANT_ID,
          "00000000-0000-0000-0000-000000000000",
          7,
        ),
      ).rejects.toThrow("not found");
    });

    it("throws when invoice already has a factoring assignment", async () => {
      const claimId = await makeClaim();
      const res = await service.setPaymentTerms(TENANT_ID, claimId, {
        paymentTermType: "factoring",
        factoringDays: 2,
      });
      await expect(
        service.createAssignment(TENANT_ID, res.invoice.id, 7),
      ).rejects.toThrow("already has a factoring assignment");
    });
  });

  describe("listAssignments", () => {
    it("returns assignments for the tenant", async () => {
      const list = await service.listAssignments(TENANT_ID);
      expect(Array.isArray(list)).toBe(true);
      // At least the ones created in the tests above
      expect(list.length).toBeGreaterThan(0);
      for (const item of list) {
        expect(item.tenantId).toBe(TENANT_ID);
      }
    });

    it("filters by status", async () => {
      const assigned = await service.listAssignments(TENANT_ID, {
        status: "assigned",
      });
      for (const item of assigned) {
        expect(item.status).toBe("assigned");
      }

      const returned = await service.listAssignments(TENANT_ID, {
        status: "returned",
      });
      expect(returned).toHaveLength(0);
    });

    it("respects limit and offset", async () => {
      const first = await service.listAssignments(TENANT_ID, {
        limit: 1,
        offset: 0,
      });
      const second = await service.listAssignments(TENANT_ID, {
        limit: 1,
        offset: 1,
      });
      expect(first).toHaveLength(1);
      if (second.length > 0) {
        expect(first[0]!.id).not.toBe(second[0]!.id);
      }
    });
  });
});
