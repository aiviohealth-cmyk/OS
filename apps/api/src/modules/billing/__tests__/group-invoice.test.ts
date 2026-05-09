import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  db,
  tenants,
  tenantGroups,
  invoices,
  billingClaims,
  billingPeriods,
  patients,
  kostentraeger,
  eq,
  and,
} from "@aivio/db";
import { groupInvoiceService } from "../services/group-invoice.js";

let GROUP_ID: string;
let TENANT_A_ID: string;
let TENANT_B_ID: string;
let TENANT_SELF_ID: string;

describe("groupInvoiceService", () => {
  beforeAll(async () => {
    const ts = Date.now();

    // Create a tenant group
    const [group] = await db
      .insert(tenantGroups)
      .values({
        name: "Test Holding GmbH",
        holdingName: "Test Holding GmbH",
        holdingAddress: {
          street: "Holdingstr. 1",
          postalCode: "40210",
          city: "Düsseldorf",
          country: "DE",
        },
      })
      .returning();
    GROUP_ID = group!.id;

    // Create tenants
    const [tA] = await db
      .insert(tenants)
      .values({
        name: "Pflegedienst Alpha",
        slug: `gi-alpha-${ts}`,
        bundesland: "NRW",
        groupId: GROUP_ID,
        billingInvoiceTarget: "group",
      })
      .returning();
    TENANT_A_ID = tA!.id;

    const [tB] = await db
      .insert(tenants)
      .values({
        name: "Pflegedienst Beta",
        slug: `gi-beta-${ts}`,
        bundesland: "NRW",
        groupId: GROUP_ID,
        billingInvoiceTarget: "group",
      })
      .returning();
    TENANT_B_ID = tB!.id;

    // Tenant with billing_invoice_target='self' — must be excluded from Sammelrechnung
    const [tSelf] = await db
      .insert(tenants)
      .values({
        name: "Pflegedienst Self",
        slug: `gi-self-${ts}`,
        bundesland: "NRW",
        groupId: GROUP_ID,
        billingInvoiceTarget: "self",
      })
      .returning();
    TENANT_SELF_ID = tSelf!.id;

    // Create kostentraeger per tenant
    const [ktA] = await db
      .insert(kostentraeger)
      .values({
        tenantId: TENANT_A_ID,
        name: "AOK NRW Alpha",
        type: "pflegekasse",
        ikNummer: "680111201",
      })
      .returning();

    const [ktB] = await db
      .insert(kostentraeger)
      .values({
        tenantId: TENANT_B_ID,
        name: "AOK NRW Beta",
        type: "pflegekasse",
        ikNummer: "680111202",
      })
      .returning();

    // Create patients
    const patientBase = {
      dateOfBirth: "1950-01-01",
      pflegeGrad: "pg3" as const,
      street: "Teststraße",
      houseNumber: "1",
      postalCode: "40210",
      city: "Düsseldorf",
    };

    const [patA] = await db
      .insert(patients)
      .values({
        tenantId: TENANT_A_ID,
        firstName: "Anna",
        lastName: "Alpha",
        kostentraegerId: ktA!.id,
        ...patientBase,
      })
      .returning();

    const [patB] = await db
      .insert(patients)
      .values({
        tenantId: TENANT_B_ID,
        firstName: "Bernd",
        lastName: "Beta",
        kostentraegerId: ktB!.id,
        ...patientBase,
      })
      .returning();

    // Create billing periods
    const [periodA] = await db
      .insert(billingPeriods)
      .values({
        tenantId: TENANT_A_ID,
        year: 2026,
        month: 4,
        status: "closed",
      })
      .returning();

    const [periodB] = await db
      .insert(billingPeriods)
      .values({
        tenantId: TENANT_B_ID,
        year: 2026,
        month: 4,
        status: "closed",
      })
      .returning();

    // Create billing_claims
    const [claimA] = await db
      .insert(billingClaims)
      .values({
        tenantId: TENANT_A_ID,
        billingPeriodId: periodA!.id,
        patientId: patA!.id,
        kostentraegerIk: "680111201",
        kostentraegerName: "AOK NRW Alpha",
        totalCents: 150000,
        status: "accepted",
      })
      .returning();

    const [claimB] = await db
      .insert(billingClaims)
      .values({
        tenantId: TENANT_B_ID,
        billingPeriodId: periodB!.id,
        patientId: patB!.id,
        kostentraegerIk: "680111202",
        kostentraegerName: "AOK NRW Beta",
        totalCents: 200000,
        status: "accepted",
      })
      .returning();

    // Single invoices referenced by the Sammelrechnung aggregation query
    await db.insert(invoices).values({
      tenantId: TENANT_A_ID,
      claimId: claimA!.id,
      invoiceNumber: `TEST-INV-A-${ts}`,
      invoiceDate: "2026-04-30",
      dueDateDays: 30,
      totalCents: 150000,
      invoiceTarget: "single",
    });

    await db.insert(invoices).values({
      tenantId: TENANT_B_ID,
      claimId: claimB!.id,
      invoiceNumber: `TEST-INV-B-${ts}`,
      invoiceDate: "2026-04-30",
      dueDateDays: 30,
      totalCents: 200000,
      invoiceTarget: "single",
    });
  });

  afterAll(async () => {
    // cascade: invoices -> billingClaims -> billingPeriods -> patients -> kostentraeger -> tenants -> tenantGroups
    // invoices with group_id must be deleted before tenants (FK)
    await db.delete(invoices).where(eq(invoices.groupId, GROUP_ID));
    for (const tId of [TENANT_A_ID, TENANT_B_ID, TENANT_SELF_ID]) {
      await db.delete(invoices).where(eq(invoices.tenantId, tId));
      await db.delete(billingClaims).where(eq(billingClaims.tenantId, tId));
      await db.delete(billingPeriods).where(eq(billingPeriods.tenantId, tId));
      await db.delete(patients).where(eq(patients.tenantId, tId));
      await db.delete(kostentraeger).where(eq(kostentraeger.tenantId, tId));
      await db.delete(tenants).where(eq(tenants.id, tId));
    }
    await db.delete(tenantGroups).where(eq(tenantGroups.id, GROUP_ID));
  });

  describe("generate()", () => {
    it("aggregates billing_claims from group tenants into a group invoice", async () => {
      const inv = await groupInvoiceService.generate(GROUP_ID, "2026-04");

      expect(inv).toBeDefined();
      expect(inv.groupId).toBe(GROUP_ID);
      expect(inv.period).toBe("2026-04");
      expect(inv.invoiceNumber).toMatch(/^SRGR-202604-\d{4}$/);
      expect(inv.lineItems).toHaveLength(2);
      expect(inv.totalCents).toBe(350000);

      // cleanup this generated invoice so other tests start fresh
      await db.delete(invoices).where(eq(invoices.id, inv.id));
    });

    it("excludes tenants with billing_invoice_target='self'", async () => {
      const inv = await groupInvoiceService.generate(GROUP_ID, "2026-04");
      const tenantIds = inv.lineItems.map((l) => l.tenantId);
      expect(tenantIds).not.toContain(TENANT_SELF_ID);
      await db.delete(invoices).where(eq(invoices.id, inv.id));
    });

    it("invoice is persisted with invoice_target='group'", async () => {
      const inv = await groupInvoiceService.generate(GROUP_ID, "2026-04");
      const [persisted] = await db
        .select()
        .from(invoices)
        .where(
          and(eq(invoices.id, inv.id), eq(invoices.invoiceTarget, "group")),
        )
        .limit(1);

      expect(persisted).toBeDefined();
      expect(persisted!.groupId).toBe(GROUP_ID);
      await db.delete(invoices).where(eq(invoices.id, inv.id));
    });

    it("throws when group has no tenants with billing_invoice_target=group", async () => {
      const [emptyGroup] = await db
        .insert(tenantGroups)
        .values({ name: "Empty Group" })
        .returning();

      try {
        await expect(
          groupInvoiceService.generate(emptyGroup!.id, "2026-04"),
        ).rejects.toThrow("No tenants with billing_invoice_target=group found");
      } finally {
        await db
          .delete(tenantGroups)
          .where(eq(tenantGroups.id, emptyGroup!.id));
      }
    });

    it("invoice number increments per period", async () => {
      const inv1 = await groupInvoiceService.generate(GROUP_ID, "2026-04");
      const inv2 = await groupInvoiceService.generate(GROUP_ID, "2026-04");

      const seq1 = Number.parseInt(inv1.invoiceNumber.split("-")[2]!);
      const seq2 = Number.parseInt(inv2.invoiceNumber.split("-")[2]!);
      expect(seq2).toBeGreaterThan(seq1);

      await db.delete(invoices).where(eq(invoices.id, inv1.id));
      await db.delete(invoices).where(eq(invoices.id, inv2.id));
    });
  });

  describe("list()", () => {
    it("returns group invoices filtered by groupId", async () => {
      const inv = await groupInvoiceService.generate(GROUP_ID, "2026-04");
      const list = await groupInvoiceService.list(GROUP_ID);

      expect(Array.isArray(list)).toBe(true);
      for (const item of list) {
        // raw SQL returns snake_case, ORM returns camelCase — handle both
        expect((item as any).group_id ?? (item as any).groupId).toBe(GROUP_ID);
      }
      await db.delete(invoices).where(eq(invoices.id, inv.id));
    });

    it("filters by period when provided", async () => {
      const inv = await groupInvoiceService.generate(GROUP_ID, "2026-04");
      const list = await groupInvoiceService.list(GROUP_ID, "2026-04");
      expect(Array.isArray(list)).toBe(true);
      await db.delete(invoices).where(eq(invoices.id, inv.id));
    });
  });

  describe("getById()", () => {
    it("returns null for unknown invoice id", async () => {
      const result = await groupInvoiceService.getById(
        "00000000-0000-0000-0000-000000000000",
        GROUP_ID,
      );
      expect(result).toBeNull();
    });

    it("returns invoice by id when groupId matches", async () => {
      const generated = await groupInvoiceService.generate(GROUP_ID, "2026-04");
      const found = await groupInvoiceService.getById(generated.id, GROUP_ID);
      expect(found).not.toBeNull();
      expect(found!.id).toBe(generated.id);
      await db.delete(invoices).where(eq(invoices.id, generated.id));
    });
  });
});
