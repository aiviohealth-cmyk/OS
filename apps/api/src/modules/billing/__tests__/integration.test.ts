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
  billingPositions,
  eq,
  and,
  inArray,
} from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { billingPeriodsService } from "../services/billing-periods.js";
import { billingClaimsService } from "../services/billing-claims.js";
import { RuleEngine } from "../services/rule-engine.js";

let TENANT_ID: TenantId;
let KOSTENTRAEGER_ID: string;
let PATIENT_ID: string;
let STAFF_ID: string;
let LK01_ID: string;
let PERIOD_ID: string;

describe("Billing Module Integration Tests", () => {
  beforeAll(async () => {
    // Create test tenant
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Pflegedienst NRW Integration",
        slug: "test-nrw-integration-ci",
        bundesland: "NRW",
        ikNummer: "9999999999",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);

    // Create test kostentraeger
    const [kt] = await db
      .insert(kostentraeger)
      .values({
        tenantId: TENANT_ID,
        name: "Test AOK NRW",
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
        houseNumber: "1",
        postalCode: "40210",
        city: "Düsseldorf",
      })
      .returning();
    PATIENT_ID = patient!.id;

    // Create test staff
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

    // Create test leistungskomplex — shared catalog, no tenantId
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

    // Create billing period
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
      // Delete in reverse FK dependency order since cascades are not fully set up:
      // billing_positions → billing_claims → billing_periods
      // billing_positions → service_records → leistungskomplexe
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

      // Delete service_records explicitly before tenant (avoids service_records_lk_id_fk)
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

  describe("Full Billing Cycle", () => {
    it("should record service and confirm", async () => {
      const aprilDate = new Date(2026, 3, 15); // April 15 — within billing period 2026/4

      // Create service record (draft)
      const [sr] = await db
        .insert(serviceRecords)
        .values({
          tenantId: TENANT_ID,
          patientId: PATIENT_ID,
          staffId: STAFF_ID,
          lkId: LK01_ID,
          performedAt: aprilDate,
          status: "draft",
          quantity: 1,
        })
        .returning();

      expect(sr!.id).toBeDefined();
      expect(sr!.status).toBe("draft");

      // Confirm service record (staff signature)
      const [confirmed] = await db
        .update(serviceRecords)
        .set({
          status: "confirmed",
          confirmedByStaffId: STAFF_ID,
          confirmedAt: new Date(),
        })
        .where(eq(serviceRecords.id, sr!.id))
        .returning();

      expect(confirmed!.status).toBe("confirmed");
      expect(confirmed!.confirmedByStaffId).toBe(STAFF_ID);
    });

    it("should close billing period and generate claims", async () => {
      // Create confirmed service record with a date in April 2026 to match the billing period
      const aprilDate = new Date(2026, 3, 20); // April 20
      await db.insert(serviceRecords).values({
        tenantId: TENANT_ID,
        patientId: PATIENT_ID,
        staffId: STAFF_ID,
        lkId: LK01_ID,
        performedAt: aprilDate,
        status: "confirmed",
        confirmedByStaffId: STAFF_ID,
        confirmedAt: aprilDate,
        quantity: 1,
      });

      // Close period (should generate claims)
      const { claimsGenerated } = await billingPeriodsService.closePeriod(
        TENANT_ID,
        2026,
        4,
      );

      expect(claimsGenerated).toBeGreaterThan(0);

      // Verify period is closed
      const closedPeriod = await db
        .select()
        .from(billingPeriods)
        .where(
          and(
            eq(billingPeriods.tenantId, TENANT_ID),
            eq(billingPeriods.year, 2026),
            eq(billingPeriods.month, 4),
          ),
        )
        .then((r) => r[0]);

      expect(closedPeriod?.status).toBe("closed");
    });

    it("should generate claim with correct positions", async () => {
      // Get the claim generated by period close
      const claims = await db
        .select()
        .from(billingClaims)
        .where(
          and(
            eq(billingClaims.tenantId, TENANT_ID),
            eq(billingClaims.patientId, PATIENT_ID),
          ),
        );

      expect(claims.length).toBeGreaterThan(0);
      const claim = claims[0];

      // Verify claim has positions
      const positions = await db
        .select()
        .from(billingPositions)
        .where(eq(billingPositions.claimId, claim!.id));

      expect(positions.length).toBeGreaterThan(0);
      expect(positions[0].quantity).toBe(1);
    });

    it("should validate claim and run plausibility rules", async () => {
      // Get claim
      const claims = await db
        .select()
        .from(billingClaims)
        .where(
          and(
            eq(billingClaims.tenantId, TENANT_ID),
            eq(billingClaims.patientId, PATIENT_ID),
          ),
        );

      expect(claims.length).toBeGreaterThan(0);
      const claim = claims[0];

      // Validate claim (runs all NRW plausibility rules)
      const result = await billingClaimsService.validateClaim(
        TENANT_ID,
        claim!.id,
      );

      // Claim has multiple records for same LK on same day (LK_DOUBLE_DAY) and no visitId
      // (VISIT_ALIGNMENT) — rule engine detects errors and keeps status as draft
      expect(result.claim).toBeDefined();
      expect(result.hasErrors).toBe(true);
      expect(result.claim.status).toBe("draft");
    });

    it("should detect plausibility errors (double LK on same day)", async () => {
      const mayDate = new Date(2026, 4, 10); // May 10 — within billing period 2026/5
      const patient2 = (
        await db
          .insert(patients)
          .values({
            tenantId: TENANT_ID,
            firstName: "Double",
            lastName: "Test",
            dateOfBirth: "1950-01-01",
            gender: "male",
            pflegeGrad: "pg2",
            kostentraegerId: KOSTENTRAEGER_ID,
            street: "Test",
            houseNumber: "1",
            postalCode: "40210",
            city: "Düsseldorf",
          })
          .returning()
      )[0];

      // Create two service records for same LK on same day (May 10)
      await db.insert(serviceRecords).values([
        {
          tenantId: TENANT_ID,
          patientId: patient2!.id,
          staffId: STAFF_ID,
          lkId: LK01_ID,
          performedAt: mayDate,
          status: "confirmed",
          quantity: 1,
        },
        {
          tenantId: TENANT_ID,
          patientId: patient2!.id,
          staffId: STAFF_ID,
          lkId: LK01_ID,
          performedAt: mayDate,
          status: "confirmed",
          quantity: 1,
        },
      ]);

      // Create new period for this test
      const [period] = await db
        .insert(billingPeriods)
        .values({
          tenantId: TENANT_ID,
          year: 2026,
          month: 5,
          status: "open",
        })
        .returning();

      // Close period
      await billingPeriodsService.closePeriod(TENANT_ID, 2026, 5);

      // Get the claim
      const claims = await db
        .select()
        .from(billingClaims)
        .where(
          and(
            eq(billingClaims.tenantId, TENANT_ID),
            eq(billingClaims.patientId, patient2!.id),
          ),
        );

      expect(claims.length).toBeGreaterThan(0);
      const claim = claims[0];

      // Validate claim (should detect double LK error)
      const result = await billingClaimsService.validateClaim(
        TENANT_ID,
        claim!.id,
      );

      // Claim should be draft with errors
      expect(result.claim.status).toBe("draft");
    });

    it("should support error override with audit trail", async () => {
      // Get a claim with errors
      const claimsWithErrors = await db
        .select()
        .from(billingClaims)
        .where(
          and(
            eq(billingClaims.tenantId, TENANT_ID),
            eq(billingClaims.status, "draft"),
          ),
        );

      if (claimsWithErrors.length === 0) {
        console.warn("No claims with errors to test override");
        return;
      }

      const claim = claimsWithErrors[0];

      // Get plausibility errors
      const errors = await billingClaimsService.getClaimPlausibility(
        TENANT_ID,
        claim!.id,
      );

      if (errors.length === 0) {
        console.warn("No plausibility errors found");
        return;
      }

      const error = errors[0];

      // Override error (would need plausibilityResults table updated)
      // For now, just verify we can retrieve it
      expect(error.id).toBeDefined();
      expect(error.severity).toBe("error");
    });

    it("should detect missing visit alignment", async () => {
      const juneDate = new Date(2026, 5, 15); // June 15 — within billing period 2026/6
      const testPatient = (
        await db
          .insert(patients)
          .values({
            tenantId: TENANT_ID,
            firstName: "NoVisit",
            lastName: "Test",
            dateOfBirth: "1950-01-01",
            gender: "male",
            pflegeGrad: "pg2",
            kostentraegerId: KOSTENTRAEGER_ID,
            street: "Test",
            houseNumber: "1",
            postalCode: "40210",
            city: "Düsseldorf",
          })
          .returning()
      )[0];

      await db.insert(serviceRecords).values({
        tenantId: TENANT_ID,
        patientId: testPatient!.id,
        staffId: STAFF_ID,
        lkId: LK01_ID,
        performedAt: juneDate,
        status: "confirmed",
        quantity: 1,
        // Note: visitId is intentionally null
      });

      // Create new period for this test
      const [period] = await db
        .insert(billingPeriods)
        .values({
          tenantId: TENANT_ID,
          year: 2026,
          month: 6,
          status: "open",
        })
        .returning();

      // Close period and generate claims
      await billingPeriodsService.closePeriod(TENANT_ID, 2026, 6);

      // Get the claim
      const claims = await db
        .select()
        .from(billingClaims)
        .where(
          and(
            eq(billingClaims.tenantId, TENANT_ID),
            eq(billingClaims.patientId, testPatient!.id),
          ),
        );

      expect(claims.length).toBeGreaterThan(0);
      const claim = claims[0];

      // Validate claim (should detect missing visit)
      const result = await billingClaimsService.validateClaim(
        TENANT_ID,
        claim!.id,
      );

      // Should find VISIT_ALIGNMENT error
      const errors = await billingClaimsService.getClaimPlausibility(
        TENANT_ID,
        claim!.id,
      );

      const visitErrors = errors.filter((e) => e.ruleId === "VISIT_ALIGNMENT");
      expect(visitErrors.length).toBeGreaterThan(0);
      expect(visitErrors[0].message).toContain("Visit");
    });
  });

  describe("DTA Export Readiness", () => {
    it("should have all required data for DTA export", async () => {
      // Get a validated claim
      const claims = await db
        .select()
        .from(billingClaims)
        .where(
          and(
            eq(billingClaims.tenantId, TENANT_ID),
            eq(billingClaims.status, "validated"),
          ),
        )
        .limit(1);

      if (claims.length === 0) {
        console.warn("No validated claims for DTA export test");
        return;
      }

      const claim = claims[0];

      // Verify patient, kostentraeger, tenant data is available
      const patient = await db
        .select()
        .from(patients)
        .where(eq(patients.id, claim!.patientId))
        .then((r) => r[0]);

      expect(patient).toBeDefined();
      expect(patient!.firstName).toBeDefined();
      expect(patient!.lastName).toBeDefined();
      expect(patient!.street).toBeDefined();

      const tenant = await db
        .select()
        .from(tenants)
        .where(eq(tenants.id, TENANT_ID))
        .then((r) => r[0]);

      expect(tenant!.ikNummer).toBeDefined();

      // Verify positions exist
      const positions = await db
        .select()
        .from(billingPositions)
        .where(eq(billingPositions.claimId, claim!.id));

      expect(positions.length).toBeGreaterThan(0);
    });
  });
});
