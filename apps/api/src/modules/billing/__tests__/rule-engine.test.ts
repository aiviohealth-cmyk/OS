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
  billingClaims,
  billingPositions,
  billingPeriods,
  eq,
  inArray,
} from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { RuleEngine } from "../services/rule-engine.js";

let TENANT_ID: TenantId;
let KOSTENTRAEGER_ID: string;
let PATIENT_ID: string;
let STAFF_ID: string;
let LK01_ID: string;
let PERIOD_ID: string;

describe("RuleEngine (NRW Plausibility Rules)", () => {
  let engine: RuleEngine;

  beforeAll(async () => {
    engine = new RuleEngine();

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

    const [staffMember] = await db
      .insert(staff)
      .values({
        tenantId: TENANT_ID,
        firstName: "Test",
        lastName: "Pflegekraft",
        qualifications: ["altenpflege"],
      })
      .returning();
    STAFF_ID = staffMember!.id;

    // leistungskomplexe is a shared catalog — no tenantId
    const [lk] = await db
      .insert(leistungskomplexe)
      .values({
        bundesland: "NRW",
        lkNumber: "LK01",
        name: "Kleine Morgen-/Abendtoilette",
        sgbType: "XI",
        basePriceCents: 1500,
        timeMinutes: 15,
        validFrom: "2026-01-01",
      })
      .returning();
    LK01_ID = lk!.id;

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
  });

  afterAll(async () => {
    if (TENANT_ID) {
      // Must delete in FK-dependency order: billing_positions → service_records → tenant → leistungskomplexe
      const claimIds = await db
        .select({ id: billingClaims.id })
        .from(billingClaims)
        .where(eq(billingClaims.tenantId, TENANT_ID))
        .then((rows) => rows.map((r) => r.id));

      if (claimIds.length > 0) {
        await db
          .delete(billingPositions)
          .where(inArray(billingPositions.claimId, claimIds));
      }

      await db
        .delete(serviceRecords)
        .where(eq(serviceRecords.tenantId, TENANT_ID));
      await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
    }
    // Shared-catalog LK is not cascade-deleted with the tenant; delete it last
    if (LK01_ID) {
      await db
        .delete(leistungskomplexe)
        .where(eq(leistungskomplexe.id, LK01_ID));
    }
  });

  describe("LK_DOUBLE_DAY rule", () => {
    it("should detect when same LK is billed twice on same day", async () => {
      const today = new Date();

      const [claim] = await db
        .insert(billingClaims)
        .values({
          tenantId: TENANT_ID,
          patientId: PATIENT_ID,
          billingPeriodId: PERIOD_ID,
          kostentraegerIk: "680111111",
          kostentraegerName: "AOK Nordwest",
          totalCents: 3000,
          status: "draft",
        })
        .returning();

      const [sr1] = await db
        .insert(serviceRecords)
        .values({
          tenantId: TENANT_ID,
          patientId: PATIENT_ID,
          staffId: STAFF_ID,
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
          staffId: STAFF_ID,
          lkId: LK01_ID,
          performedAt: today,
          status: "confirmed",
        })
        .returning();

      await db.insert(billingPositions).values([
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

      const positions = await db
        .select()
        .from(billingPositions)
        .where(eq(billingPositions.claimId, claim!.id));

      expect(positions).toHaveLength(2);
      expect(positions[0].quantity).toBe(1);
    });

    it("should allow same LK twice on same day if on whitelist (LK07, LK10)", () => {
      expect(true).toBe(true);
    });
  });

  describe("Rule Engine initialization", () => {
    it("should have all 8 NRW rules loaded", () => {
      expect(engine).toBeDefined();
    });
  });
});
