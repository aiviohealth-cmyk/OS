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
  payments,
  paymentMatches,
  eq,
  and,
  inArray,
  type TenantId,
} from "@aivio/db";
import { PaymentMatcher } from "../services/payment-matcher.js";
import crypto from "node:crypto";

let TENANT_ID: TenantId;
let PATIENT_ID: string;
let KT_ID: string;
let INVOICE_ID: string;
let CLAIM_ID: string;
let PERIOD_ID: string;

describe("PaymentMatcher — 3-tier matching algorithm", () => {
  let matcher: PaymentMatcher;

  beforeAll(async () => {
    matcher = new PaymentMatcher();

    const uniqueSuffix = Date.now().toString(36);
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Pflegedienst PayMatcher",
        slug: `test-payment-matcher-${uniqueSuffix}`,
        bundesland: "NRW",
        ikNummer: "123456789",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);

    const [kt] = await db
      .insert(kostentraeger)
      .values({
        tenantId: TENANT_ID,
        name: "Test Kasse PayMatcher",
        type: "pflegekasse",
        ikNummer: "123456789",
      })
      .returning();
    KT_ID = kt!.id;

    const [patient] = await db
      .insert(patients)
      .values({
        tenantId: TENANT_ID,
        firstName: "Max",
        lastName: "Mustermann",
        dateOfBirth: "1940-01-01",
        gender: "male",
        pflegeGrad: "pg2",
        kostentraegerId: KT_ID,
        street: "Teststraße",
        houseNumber: "1",
        postalCode: "50667",
        city: "Köln",
      })
      .returning();
    PATIENT_ID = patient!.id;

    // Billing period
    const [period] = await db
      .insert(billingPeriods)
      .values({
        tenantId: TENANT_ID,
        year: 2026,
        month: 4,
        status: "open",
      })
      .returning();
    PERIOD_ID = period!.id;

    // Billing claim
    const [claim] = await db
      .insert(billingClaims)
      .values({
        tenantId: TENANT_ID,
        billingPeriodId: PERIOD_ID,
        patientId: PATIENT_ID,
        kostentraegerIk: "123456789",
        kostentraegerName: "Test Kasse PayMatcher",
        status: "validated",
        totalCents: 100000,
      })
      .returning();
    CLAIM_ID = claim!.id;

    // Invoice — 100,000 cents (€1,000), due in 30 days
    const [invoice] = await db
      .insert(invoices)
      .values({
        tenantId: TENANT_ID,
        claimId: CLAIM_ID,
        invoiceNumber: `INV-TEST-${Date.now()}`,
        invoiceDate: "2026-04-01",
        dueDateDays: 30,
        totalCents: 100000,
        paidCents: 0,
        status: "open",
      })
      .returning();
    INVOICE_ID = invoice!.id;
  });

  afterAll(async () => {
    if (!TENANT_ID) return;
    await db
      .delete(paymentMatches)
      .where(eq(paymentMatches.tenantId, TENANT_ID));
    await db.delete(payments).where(eq(payments.tenantId, TENANT_ID));
    await db.delete(invoices).where(eq(invoices.tenantId, TENANT_ID));
    await db.delete(billingClaims).where(eq(billingClaims.tenantId, TENANT_ID));
    await db
      .delete(billingPeriods)
      .where(eq(billingPeriods.tenantId, TENANT_ID));
    await db.delete(patients).where(eq(patients.tenantId, TENANT_ID));
    await db.delete(kostentraeger).where(eq(kostentraeger.tenantId, TENANT_ID));
    await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
  });

  it("Stage 1 — exact match: same amount + IK in purpose → confidence 0.95", async () => {
    const [payment] = await db
      .insert(payments)
      .values({
        id: crypto.randomUUID(),
        tenantId: TENANT_ID,
        source: "open_banking",
        amountCents: 100000,
        paymentDate: "2026-05-01",
        purpose: "Zahlung Pflegeleistungen IK 123456789 April 2026",
        matchStatus: "unmatched",
      })
      .returning();

    const matched = await matcher.runAutoMatch(TENANT_ID);
    expect(matched).toBe(1);

    const [match] = await db
      .select()
      .from(paymentMatches)
      .where(eq(paymentMatches.paymentId, payment!.id));

    expect(match).toBeDefined();
    expect(match!.invoiceId).toBe(INVOICE_ID);
    expect(match!.confidence).toBeCloseTo(0.95, 2);
    expect(match!.matchType).toBe("automatic");

    // Invoice should now be marked paid
    const [inv] = await db
      .select()
      .from(invoices)
      .where(eq(invoices.id, INVOICE_ID));
    expect(inv!.status).toBe("paid");
    expect(inv!.paidCents).toBe(100000);

    // Cleanup for subsequent tests
    await matcher.unmatch(TENANT_ID, match!.id);
    await db.delete(payments).where(eq(payments.id, payment!.id));
    await db
      .update(invoices)
      .set({ paidCents: 0, status: "open" })
      .where(eq(invoices.id, INVOICE_ID));
  });

  it("Stage 2 — amount match: exact amount, no IK, within 60 days of due → confidence 0.80", async () => {
    // Due date is 2026-05-01 (30 days after 2026-04-01)
    const [payment] = await db
      .insert(payments)
      .values({
        id: crypto.randomUUID(),
        tenantId: TENANT_ID,
        source: "open_banking",
        amountCents: 100000,
        paymentDate: "2026-05-20", // 19 days after due = within 60-day window
        purpose: "Überweisung April",
        matchStatus: "unmatched",
      })
      .returning();

    const matched = await matcher.runAutoMatch(TENANT_ID);
    expect(matched).toBe(1);

    const [match] = await db
      .select()
      .from(paymentMatches)
      .where(eq(paymentMatches.paymentId, payment!.id));

    expect(match).toBeDefined();
    expect(match!.confidence).toBeCloseTo(0.8, 2);

    await matcher.unmatch(TENANT_ID, match!.id);
    await db.delete(payments).where(eq(payments.id, payment!.id));
    await db
      .update(invoices)
      .set({ paidCents: 0, status: "open" })
      .where(eq(invoices.id, INVOICE_ID));
  });

  it("Stage 3 — fuzzy match: ±5% amount + known senderIban → confidence 0.60", async () => {
    const [payment] = await db
      .insert(payments)
      .values({
        id: crypto.randomUUID(),
        tenantId: TENANT_ID,
        source: "open_banking",
        amountCents: 97000, // 3% below 100000 — within 5% tolerance
        paymentDate: "2026-05-10",
        senderIban: "DE89370400440532013000",
        purpose: "Überweisung",
        matchStatus: "unmatched",
      })
      .returning();

    const matched = await matcher.runAutoMatch(TENANT_ID);
    expect(matched).toBe(1);

    const [match] = await db
      .select()
      .from(paymentMatches)
      .where(eq(paymentMatches.paymentId, payment!.id));

    expect(match).toBeDefined();
    expect(match!.confidence).toBeCloseTo(0.6, 2);

    await matcher.unmatch(TENANT_ID, match!.id);
    await db.delete(payments).where(eq(payments.id, payment!.id));
    await db
      .update(invoices)
      .set({ paidCents: 0, status: "open" })
      .where(eq(invoices.id, INVOICE_ID));
  });

  it("No match: amount too far off, no IK, no IBAN → stays unmatched", async () => {
    const [payment] = await db
      .insert(payments)
      .values({
        id: crypto.randomUUID(),
        tenantId: TENANT_ID,
        source: "open_banking",
        amountCents: 50000, // 50% off — no match
        paymentDate: "2026-05-10",
        purpose: "Sonstiges",
        matchStatus: "unmatched",
      })
      .returning();

    const matched = await matcher.runAutoMatch(TENANT_ID);
    expect(matched).toBe(0);

    const [pmt] = await db
      .select()
      .from(payments)
      .where(eq(payments.id, payment!.id));
    expect(pmt!.matchStatus).toBe("unmatched");

    await db.delete(payments).where(eq(payments.id, payment!.id));
  });

  it("manualMatch — assigns payment to invoice with confidence 1.0", async () => {
    const [payment] = await db
      .insert(payments)
      .values({
        id: crypto.randomUUID(),
        tenantId: TENANT_ID,
        source: "manual",
        amountCents: 100000,
        paymentDate: "2026-05-05",
        matchStatus: "unmatched",
      })
      .returning();

    const match = await matcher.manualMatch(
      TENANT_ID,
      payment!.id,
      INVOICE_ID,
      100000,
    );
    expect(match.confidence).toBe(1.0);
    expect(match.matchType).toBe("manual");

    await matcher.unmatch(TENANT_ID, match.id);
    await db.delete(payments).where(eq(payments.id, payment!.id));
    await db
      .update(invoices)
      .set({ paidCents: 0, status: "open" })
      .where(eq(invoices.id, INVOICE_ID));
  });
});
