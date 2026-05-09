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
  elnwSubmissions,
  eq,
  and,
} from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { ElnwGenerator } from "../services/elnw-generator.js";
import { ElnwSubmissionsService } from "../services/elnw-submissions.js";
import { StubElnwClearinghouse } from "../services/elnw-clearinghouse.js";

let TENANT_ID: TenantId;
let CLAIM_ID: string;
let PERIOD_ID: string;

describe("eLNW XML Generator + Clearinghouse Submission", () => {
  beforeAll(async () => {
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Pflegedienst eLNW Test",
        slug: "test-elnw-ci",
        bundesland: "NRW",
        ikNummer: "111222333",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);

    const [kt] = await db
      .insert(kostentraeger)
      .values({
        tenantId: TENANT_ID,
        name: "Test DAK NRW",
        type: "pflegekasse",
        ikNummer: "102111222",
      })
      .returning();

    const [patient] = await db
      .insert(patients)
      .values({
        tenantId: TENANT_ID,
        firstName: "Gerta",
        lastName: "Müller",
        dateOfBirth: "1942-03-15",
        gender: "female",
        pflegeGrad: "pg3",
        kostentraegerId: kt!.id,
        versichertenNummer: "M123456789",
        street: "Hauptstraße",
        houseNumber: "12",
        postalCode: "40210",
        city: "Düsseldorf",
      })
      .returning();

    const [staffMember] = await db
      .insert(staff)
      .values({
        tenantId: TENANT_ID,
        firstName: "Sabine",
        lastName: "Koch",
        qualifications: ["altenpflege"],
      })
      .returning();

    const [lk] = await db
      .insert(leistungskomplexe)
      .values({
        bundesland: "NRW",
        lkNumber: "LK21",
        name: "Grundpflege",
        sgbType: "XI",
        basePriceCents: 2500,
        timeMinutes: 30,
        validFrom: "2026-01-01",
      })
      .returning();

    const [period] = await db
      .insert(billingPeriods)
      .values({
        tenantId: TENANT_ID,
        year: 2026,
        month: 4,
        status: "closed",
      })
      .returning();
    PERIOD_ID = period!.id;

    const [sr] = await db
      .insert(serviceRecords)
      .values({
        tenantId: TENANT_ID,
        patientId: patient!.id,
        staffId: staffMember!.id,
        lkId: lk!.id,
        performedAt: new Date("2026-04-10T08:00:00Z"),
        durationMinutes: 30,
        status: "confirmed",
      })
      .returning();

    const [claim] = await db
      .insert(billingClaims)
      .values({
        tenantId: TENANT_ID,
        billingPeriodId: PERIOD_ID,
        patientId: patient!.id,
        kostentraegerIk: kt!.ikNummer,
        kostentraegerName: kt!.name,
        totalCents: 5000,
        status: "validated",
      })
      .returning();
    CLAIM_ID = claim!.id;

    await db.insert(billingPositions).values({
      claimId: CLAIM_ID,
      serviceRecordId: sr!.id,
      lkId: lk!.id,
      quantity: 2,
      unitCents: 2500,
      totalCents: 5000,
    });
  });

  afterAll(async () => {
    await db
      .delete(elnwSubmissions)
      .where(eq(elnwSubmissions.tenantId, TENANT_ID));
    await db
      .delete(billingPositions)
      .where(eq(billingPositions.claimId, CLAIM_ID));
    await db.delete(billingClaims).where(eq(billingClaims.tenantId, TENANT_ID));
    await db
      .delete(serviceRecords)
      .where(eq(serviceRecords.tenantId, TENANT_ID));
    await db
      .delete(billingPeriods)
      .where(eq(billingPeriods.tenantId, TENANT_ID));
    await db.delete(patients).where(eq(patients.tenantId, TENANT_ID));
    await db.delete(staff).where(eq(staff.tenantId, TENANT_ID));
    await db.delete(kostentraeger).where(eq(kostentraeger.tenantId, TENANT_ID));
    await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
  });

  describe("ElnwGenerator", () => {
    it("generates valid XML with required §105 SGB XI fields", async () => {
      const generator = new ElnwGenerator();
      const result = await generator.generateXml(TENANT_ID, CLAIM_ID);

      expect(result.xml).toContain(
        'xmlns="http://www.gkv-datenaustausch.de/schemas/elnw/6.0"',
      );
      expect(result.xml).toContain("<Version>6.0</Version>");
      expect(result.xml).toContain("<IK>111222333</IK>");
      expect(result.xml).toContain("<IK>102111222</IK>");
      expect(result.xml).toContain(
        "<Versichertennummer>M123456789</Versichertennummer>",
      );
      expect(result.xml).toContain("<Nachname>Müller</Nachname>");
      expect(result.xml).toContain("<Vorname>Gerta</Vorname>");
      expect(result.xml).toContain("<Von>2026-04-01</Von>");
      expect(result.xml).toContain("<Bis>2026-04-30</Bis>");
      expect(result.xml).toContain("<LKNummer>LK21</LKNummer>");
      expect(result.xml).toContain("<Anzahl>2</Anzahl>");
      expect(result.xml).toContain("<Einzelbetrag>25.00</Einzelbetrag>");
      expect(result.xml).toContain("<Gesamtbetrag>50.00</Gesamtbetrag>");
    });

    it("exposes metadata fields in result", async () => {
      const generator = new ElnwGenerator();
      const result = await generator.generateXml(TENANT_ID, CLAIM_ID);

      expect(result.leistungserbringerIk).toBe("111222333");
      expect(result.kostentraegerIk).toBe("102111222");
      expect(result.versichertenNummer).toBe("M123456789");
      expect(result.leistungszeitraumVon).toBe("2026-04-01");
      expect(result.leistungszeitraumBis).toBe("2026-04-30");
      expect(result.gesamtbetragCents).toBe(5000);
    });

    it("throws for unknown claim", async () => {
      const generator = new ElnwGenerator();
      await expect(
        generator.generateXml(
          TENANT_ID,
          "00000000-0000-0000-0000-000000000000",
        ),
      ).rejects.toThrow("not found");
    });
  });

  describe("ElnwSubmissionsService with StubClearinghouse", () => {
    // Shared stub so poll tests see the same referenceId map that submitClaim populated
    const sharedStub = new StubElnwClearinghouse();
    const sharedService = new ElnwSubmissionsService(sharedStub);

    it("submits a claim and creates a pending elnw_submission record", async () => {
      const submission = await sharedService.submitClaim(TENANT_ID, CLAIM_ID);

      expect(submission.tenantId).toBe(TENANT_ID);
      expect(submission.claimId).toBe(CLAIM_ID);
      expect(submission.status).toBe("pending");
      expect(submission.referenceId).toMatch(/^STUB-/);
      expect(submission.xmlPayload).toContain("<ELNW");
      expect(submission.clearinghouse).toBe("ncara");
    });

    it("skips resubmission when a pending record exists", async () => {
      await expect(
        sharedService.submitClaim(TENANT_ID, CLAIM_ID),
      ).rejects.toThrow("pending submission already exists");
    });

    it("polls pending submission and transitions to accepted", async () => {
      // Get the existing submission
      const submissions = await sharedService.listSubmissions(TENANT_ID, {
        status: "pending",
      });
      expect(submissions.length).toBeGreaterThanOrEqual(1);

      // First poll: still pending (pollCount < 2)
      const poll1 = await sharedService.pollPendingSubmissions(TENANT_ID);
      expect(poll1.errors).toBe(0);

      // Second poll: should flip to accepted (pollCount >= 2)
      const poll2 = await sharedService.pollPendingSubmissions(TENANT_ID);
      expect(poll2.updated).toBeGreaterThanOrEqual(1);
      expect(poll2.errors).toBe(0);

      // Verify DB record is now accepted
      const accepted = await sharedService.listSubmissions(TENANT_ID, {
        status: "accepted",
      });
      expect(accepted.length).toBeGreaterThanOrEqual(1);
    });

    it("lists submissions with period filter", async () => {
      const byPeriod = await sharedService.listSubmissions(TENANT_ID, {
        billingPeriodId: PERIOD_ID,
      });
      expect(byPeriod.length).toBeGreaterThanOrEqual(1);
      expect(byPeriod.every((s) => s.billingPeriodId === PERIOD_ID)).toBe(true);
    });
  });

  describe("submitPeriod", () => {
    it("returns submitted/skipped counts for a period", async () => {
      const stub = new StubElnwClearinghouse();
      const service = new ElnwSubmissionsService(stub);

      // The existing submission is now accepted, so no more pending — all claims can be submitted again
      // Reset by deleting accepted submissions first
      await db
        .delete(elnwSubmissions)
        .where(eq(elnwSubmissions.tenantId, TENANT_ID));

      const result = await service.submitPeriod(TENANT_ID, PERIOD_ID);
      expect(result.submitted).toBeGreaterThanOrEqual(1);
      expect(typeof result.skipped).toBe("number");
      expect(Array.isArray(result.errors)).toBe(true);
    });
  });
});
