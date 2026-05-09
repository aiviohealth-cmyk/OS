import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  db,
  asTenantId,
  tenants,
  kostentraeger,
  patients,
  staff,
  leistungskomplexe,
  serviceRecords,
  billingPeriods,
  billingClaims,
  plausibilityResults,
  pflegevertraege,
  pflegevertragLeistungen,
  eq,
  and,
  inArray,
} from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { lnStatusService } from "../services/ln-status.js";

let TENANT_ID: TenantId;
let KOSTENTRAEGER_ID: string;
let PATIENT_A_ID: string; // will have full confirmed records → ready
let PATIENT_B_ID: string; // will have partial records → inProgress
let PATIENT_C_ID: string; // will have < 80% → incomplete
let STAFF_ID: string;
let LK_ID: string;
let BILLING_PERIOD_ID: string;

const TEST_YEAR = 2026;
const TEST_MONTH = 6; // June — 30 days

describe("LnStatusService", () => {
  beforeAll(async () => {
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Pflegedienst LN-Status",
        slug: "test-ln-status-ci",
        bundesland: "NRW",
        ikNummer: "8888888888",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);

    const [kt] = await db
      .insert(kostentraeger)
      .values({
        tenantId: TENANT_ID,
        name: "Test AOK LN",
        type: "pflegekasse",
        ikNummer: "680222222",
      })
      .returning();
    KOSTENTRAEGER_ID = kt!.id;

    const insertPatient = async (lastName: string, firstName: string) => {
      const [p] = await db
        .insert(patients)
        .values({
          tenantId: TENANT_ID,
          firstName,
          lastName,
          dateOfBirth: "1945-03-15",
          gender: "female",
          pflegeGrad: "pg3",
          kostentraegerId: KOSTENTRAEGER_ID,
          street: "Teststraße",
          houseNumber: "1",
          postalCode: "40210",
          city: "Düsseldorf",
        })
        .returning();
      return p!.id;
    };

    PATIENT_A_ID = await insertPatient("Müller", "Anna");
    PATIENT_B_ID = await insertPatient("Schmidt", "Bruno");
    PATIENT_C_ID = await insertPatient("Weber", "Clara");

    const [staffRow] = await db
      .insert(staff)
      .values({
        tenantId: TENANT_ID,
        firstName: "Test",
        lastName: "Pfleger",
        qualifications: ["altenpflege"],
      })
      .returning();
    STAFF_ID = staffRow!.id;

    // Shared-catalog Leistungskomplex (no tenantId)
    const existingLk = await db
      .select()
      .from(leistungskomplexe)
      .where(eq(leistungskomplexe.lkNumber, "LK_LN_TEST"))
      .then((r) => r[0]);

    if (existingLk) {
      LK_ID = existingLk.id;
    } else {
      const [lk] = await db
        .insert(leistungskomplexe)
        .values({
          bundesland: "NRW",
          lkNumber: "LK_LN_TEST",
          name: "Test LK für LN-Status",
          sgbType: "XI",
          basePriceCents: 1200,
          timeMinutes: 10,
          validFrom: "2026-01-01",
        })
        .returning();
      LK_ID = lk!.id;
    }

    // Pflegevertraege for all three patients — weekly, 3 units/period
    // Expected per month (June = 30 days): 3 * round(30/7) = 3 * 4 = 12
    const insertPflegevertrag = async (patientId: string) => {
      const contractNumber = `TEST-LN-${patientId.slice(0, 8)}`;
      const [pv] = await db
        .insert(pflegevertraege)
        .values({
          tenantId: TENANT_ID,
          patientId,
          contractNumber,
          leistungsart: "sgb_xi_grundpflege",
          status: "active",
          validFrom: "2026-01-01",
        })
        .returning();
      await db.insert(pflegevertragLeistungen).values({
        tenantId: TENANT_ID,
        pflegevertragId: pv!.id,
        leistungskomplexId: LK_ID,
        description: "Test LK weekly 3x",
        unit: "einsatz",
        frequency: "weekly",
        unitsPerPeriod: 3, // 3 * ROUND(30/7) = 3 * 4 = 12 expected
        priceCents: 1200,
      });
    };

    await insertPflegevertrag(PATIENT_A_ID);
    await insertPflegevertrag(PATIENT_B_ID);
    await insertPflegevertrag(PATIENT_C_ID);

    // Helper: insert confirmed service records for a patient in June 2026
    const insertConfirmed = async (patientId: string, count: number) => {
      for (let i = 1; i <= count; i++) {
        const performedAt = new Date(TEST_YEAR, TEST_MONTH - 1, i);
        await db.insert(serviceRecords).values({
          tenantId: TENANT_ID,
          patientId,
          staffId: STAFF_ID,
          lkId: LK_ID,
          performedAt,
          status: "confirmed",
          confirmedByStaffId: STAFF_ID,
          confirmedAt: performedAt,
          quantity: 1,
        });
      }
    };

    // Patient A: 12 confirmed (== 12 expected) → ready
    await insertConfirmed(PATIENT_A_ID, 12);
    // Patient B: 10 confirmed (10/12 = 83% ≥ 80%) → inProgress
    await insertConfirmed(PATIENT_B_ID, 10);
    // Patient C: 8 confirmed (8/12 = 67% < 80%) → incomplete
    await insertConfirmed(PATIENT_C_ID, 8);

    // Billing period shared by tests 8+9 (plausibility tests)
    const [bp] = await db
      .insert(billingPeriods)
      .values({
        tenantId: TENANT_ID,
        year: TEST_YEAR,
        month: TEST_MONTH,
        status: "closed",
      })
      .returning();
    BILLING_PERIOD_ID = bp!.id;
  });

  afterAll(async () => {
    if (!TENANT_ID) return;

    const claimIds = await db
      .select({ id: billingClaims.id })
      .from(billingClaims)
      .where(eq(billingClaims.tenantId, TENANT_ID))
      .then((r) => r.map((c) => c.id));

    if (claimIds.length > 0) {
      await db
        .delete(plausibilityResults)
        .where(inArray(plausibilityResults.claimId, claimIds));
    }

    await db
      .delete(serviceRecords)
      .where(eq(serviceRecords.tenantId, TENANT_ID));
    await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
  });

  it("returns empty result when no records exist for a different month", async () => {
    const result = await lnStatusService.getLnStatus(TENANT_ID, 2025, 1);
    expect(result.period).toEqual({ year: 2025, month: 1 });
    expect(result.patients).toHaveLength(0);
    expect(result.summary).toEqual({ ready: 0, inProgress: 0, incomplete: 0 });
  });

  it("returns all three patients for June 2026", async () => {
    const result = await lnStatusService.getLnStatus(
      TENANT_ID,
      TEST_YEAR,
      TEST_MONTH,
    );
    expect(result.period).toEqual({ year: TEST_YEAR, month: TEST_MONTH });
    expect(result.patients).toHaveLength(3);
  });

  it("assigns ready status when confirmedCount >= expectedCount and no plausibility issues", async () => {
    const result = await lnStatusService.getLnStatus(
      TENANT_ID,
      TEST_YEAR,
      TEST_MONTH,
    );
    const patientA = result.patients.find((p) => p.patientId === PATIENT_A_ID);
    expect(patientA).toBeDefined();
    expect(patientA!.confirmedCount).toBe(12);
    expect(patientA!.expectedCount).toBe(12);
    expect(patientA!.status).toBe("ready");
    expect(patientA!.hasPlausibilityErrors).toBe(false);
  });

  it("assigns inProgress when confirmed >= 80% of expected but not all", async () => {
    const result = await lnStatusService.getLnStatus(
      TENANT_ID,
      TEST_YEAR,
      TEST_MONTH,
    );
    const patientB = result.patients.find((p) => p.patientId === PATIENT_B_ID);
    expect(patientB).toBeDefined();
    expect(patientB!.confirmedCount).toBe(10);
    expect(patientB!.expectedCount).toBe(12);
    expect(patientB!.status).toBe("inProgress");
  });

  it("assigns incomplete when confirmed < 80% of expected", async () => {
    const result = await lnStatusService.getLnStatus(
      TENANT_ID,
      TEST_YEAR,
      TEST_MONTH,
    );
    const patientC = result.patients.find((p) => p.patientId === PATIENT_C_ID);
    expect(patientC).toBeDefined();
    expect(patientC!.confirmedCount).toBe(8);
    expect(patientC!.expectedCount).toBe(12);
    expect(patientC!.status).toBe("incomplete");
  });

  it("computes correct summary counts", async () => {
    const result = await lnStatusService.getLnStatus(
      TENANT_ID,
      TEST_YEAR,
      TEST_MONTH,
    );
    expect(result.summary.ready).toBe(1);
    expect(result.summary.inProgress).toBe(1);
    expect(result.summary.incomplete).toBe(1);
  });

  it("returns patient names in Nachname, Vorname format sorted alphabetically", async () => {
    const result = await lnStatusService.getLnStatus(
      TENANT_ID,
      TEST_YEAR,
      TEST_MONTH,
    );
    const names = result.patients.map((p) => p.patientName);
    // Müller, Schmidt, Weber — expect same order after locale sort
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "de")));
    expect(names.some((n) => n.startsWith("Müller,"))).toBe(true);
    expect(names.some((n) => n.startsWith("Schmidt,"))).toBe(true);
    expect(names.some((n) => n.startsWith("Weber,"))).toBe(true);
  });

  it("marks patient incomplete when open plausibility errors exist for their claim", async () => {
    expect(BILLING_PERIOD_ID).toBeDefined();

    const [claim] = await db
      .insert(billingClaims)
      .values({
        tenantId: TENANT_ID,
        billingPeriodId: BILLING_PERIOD_ID,
        patientId: PATIENT_A_ID,
        kostentraegerIk: "680222222",
        kostentraegerName: "Test AOK LN",
        totalCents: 0,
        status: "draft",
      })
      .returning();

    await db.insert(plausibilityResults).values({
      claimId: claim!.id,
      ruleId: "LK_TEST_ERROR",
      severity: "error",
      message: "Test plausibility error",
      resolvedAt: null,
    });

    const result = await lnStatusService.getLnStatus(
      TENANT_ID,
      TEST_YEAR,
      TEST_MONTH,
    );
    const patientA = result.patients.find((p) => p.patientId === PATIENT_A_ID);
    expect(patientA!.status).toBe("incomplete");
    expect(patientA!.hasPlausibilityErrors).toBe(true);
  });

  it("keeps patient inProgress when only warnings exist (not errors)", async () => {
    expect(BILLING_PERIOD_ID).toBeDefined();

    const [claimB] = await db
      .insert(billingClaims)
      .values({
        tenantId: TENANT_ID,
        billingPeriodId: BILLING_PERIOD_ID,
        patientId: PATIENT_B_ID,
        kostentraegerIk: "680222222",
        kostentraegerName: "Test AOK LN",
        totalCents: 0,
        status: "draft",
      })
      .returning();

    await db.insert(plausibilityResults).values({
      claimId: claimB!.id,
      ruleId: "LK_TEST_WARNING",
      severity: "warning",
      message: "Test plausibility warning",
      resolvedAt: null,
    });

    const result = await lnStatusService.getLnStatus(
      TENANT_ID,
      TEST_YEAR,
      TEST_MONTH,
    );
    const patientB = result.patients.find((p) => p.patientId === PATIENT_B_ID);
    // Still inProgress because has warnings but only 83% confirmed
    expect(patientB!.status).toBe("inProgress");
    expect(patientB!.hasPlausibilityErrors).toBe(false);
  });
});
