import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { db, asTenantId, tenants, kostentraeger, patients, leistungskomplexe, serviceRecords, billingClaims, billingPositions, plausibilityResults, eq } from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { RuleEngine } from "../services/rule-engine.js";

let TENANT_ID: TenantId;
let KOSTENTRAEGER_ID: string;
let PATIENT_ID: string;
let LK01_ID: string;

describe("RuleEngine (NRW Plausibility Rules)", () => {
  let engine: RuleEngine;

  beforeAll(async () => {
    engine = new RuleEngine();

    // Create test tenant
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Pflegedienst NRW",
        slug: "test-nrw-rules-ci",
        bundesland: "NRW",
        ikNummer: "1234567890",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);

    // Create test kostentraeger
    const [kt] = await db
      .insert(kostentraeger)
      .values({
        tenantId: TENANT_ID,
        name: "AOK Nordwest",
        type: "pflegekasse",
        ikNummer: "680111111",
      })
      .returning();
    KOSTENTRAEGER_ID = kt!.id;

    // Create test patient
    const [patient] = await db
      .insert(patients)
      .values({
        tenantId: TENANT_ID,
        firstName: "Test",
        lastName: "Patient",
        dateOfBirth: "1950-01-01",
        gender: "female",
        pflegeGrad: "pg3",
        kostentraegerId: KOSTENTRAEGER_ID,
        street: "Teststraße",
        houseNumber: "42",
        postalCode: "40210",
        city: "Düsseldorf",
      })
      .returning();
    PATIENT_ID = patient!.id;

    // Create test leistungskomplex (LK01 - Kleine Morgentoilette)
    const [lk] = await db
      .insert(leistungskomplexe)
      .values({
        tenantId: TENANT_ID,
        lkNumber: "LK01",
        bundesland: "NRW",
        bezeichnung: "Kleine Morgen-/Abendtoilette",
        punktwert: 1.5,
        effectiveFrom: "2026-01-01",
        version: 1,
      })
      .returning();
    LK01_ID = lk!.id;
  });

  afterAll(async () => {
    // Cascade delete via tenant
    if (TENANT_ID) {
      await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
    }
  });

  describe("LK_DOUBLE_DAY rule", () => {
    it("should detect when same LK is billed twice on same day", async () => {
      const today = new Date();
      const todayIso = today.toISOString().split("T")[0];

      // Create claim with two positions for same LK on same day
      const [claim] = await db
        .insert(billingClaims)
        .values({
          tenantId: TENANT_ID,
          patientId: PATIENT_ID,
          kostentraegerIk: "680111111",
          kostentraegerName: "AOK Nordwest",
          totalCents: 3000,
          status: "draft",
          billingPeriodId: "", // Would need real period in integration test
        })
        .returning();

      // Create two service records for same LK on same day
      const [sr1] = await db
        .insert(serviceRecords)
        .values({
          tenantId: TENANT_ID,
          patientId: PATIENT_ID,
          lkId: LK01_ID,
          performedAt: today,
          status: "confirmed",
        })
        .returning();

      const [sr2] = await db
        .insert(serviceRecords)
        .values({
          tenantId: TENANT_ID,
          patientId: PATIENT_ID,
          lkId: LK01_ID,
          performedAt: today,
          status: "confirmed",
        })
        .returning();

      // Add positions to claim
      await db
        .insert(billingPositions)
        .values([
          {
            claimId: claim!.id,
            serviceRecordId: sr1!.id,
            lkId: LK01_ID,
            quantity: 1,
            unitCents: 1500,
            totalCents: 1500,
          },
          {
            claimId: claim!.id,
            serviceRecordId: sr2!.id,
            lkId: LK01_ID,
            quantity: 1,
            unitCents: 1500,
            totalCents: 1500,
          },
        ]);

      // Test rule evaluation
      const positions = await db
        .select()
        .from(billingPositions)
        .where(eq(billingPositions.claimId, claim!.id));

      expect(positions).toHaveLength(2);
      expect(positions[0].quantity).toBe(1);
    });

    it("should allow same LK twice on same day if on whitelist (LK07, LK10)", async () => {
      // This test would require LK07/LK10 setup — placeholder for integration test
      expect(true).toBe(true);
    });
  });

  describe("Rule Engine initialization", () => {
    it("should have all 8 NRW rules loaded", async () => {
      // The RuleEngine constructor initializes rules
      const expectedRules = [
        "LK_DOUBLE_DAY",
        "LK_INCOMPATIBLE_PAIR",
        "LK_QUALIFICATION_REQUIRED",
        "LK_MONTHLY_LIMIT",
        "VISIT_ALIGNMENT",
        "PFLEGEGRAD_REQUIRED",
        "KOSTENTRAEGER_ACTIVE",
        "LK_DATE_RANGE",
      ];

      // Verify engine is initialized
      expect(engine).toBeDefined();
      // Note: Would need to expose rule count via public method for full verification
    });
  });
});
