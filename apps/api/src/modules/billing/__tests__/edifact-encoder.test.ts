import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  asTenantId,
  billingClaims,
  billingPeriods,
  billingPositions,
  db,
  eq,
  kostentraeger,
  leistungskomplexe,
  patients,
  serviceRecords,
  staff,
  tenants,
} from "@orai/db";
import type { TenantId } from "@orai/db";
import { EdifactEncoder, buildEdifactExport } from "../services/edifact-encoder.js";

let TENANT_ID: TenantId;
let CLAIM_ID: string;
let PERIOD_ID: string;
let LK_ID: string;

describe("EDIFACT Encoder Service (§105 SGB XI DTA-Format)", () => {
  beforeAll(async () => {
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Pflegedienst EDIFACT Test",
        slug: "test-edifact-ci",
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
        lkNumber: "LK99-ENC",
        name: "Grundpflege (CI Test)",
        sgbType: "XI",
        basePriceCents: 2500,
        timeMinutes: 30,
        validFrom: "2026-01-01",
      })
      .returning();
    LK_ID = lk!.id;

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
    if (CLAIM_ID) await db.delete(billingPositions).where(eq(billingPositions.claimId, CLAIM_ID));
    await db.delete(billingClaims).where(eq(billingClaims.tenantId, TENANT_ID));
    await db.delete(serviceRecords).where(eq(serviceRecords.tenantId, TENANT_ID));
    await db.delete(billingPeriods).where(eq(billingPeriods.tenantId, TENANT_ID));
    await db.delete(patients).where(eq(patients.tenantId, TENANT_ID));
    await db.delete(staff).where(eq(staff.tenantId, TENANT_ID));
    await db.delete(kostentraeger).where(eq(kostentraeger.tenantId, TENANT_ID));
    if (LK_ID) await db.delete(leistungskomplexe).where(eq(leistungskomplexe.id, LK_ID));
    await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
  });

  describe("EdifactEncoder (single claim)", () => {
    const config = {
      senderIK: "111222333",
      receiverIK: "102111222",
      senderName: "Pflegedienst Orai NRW",
      receiverName: "DAK Pflegekasse",
      billingPeriod: "202604",
      creationDate: "20260410",
      patient: {
        lastName: "Müller",
        firstName: "Gerta",
        dateOfBirth: "1942-03-15",
        versichertenNummer: "M123456789",
        street: "Hauptstraße",
        houseNumber: "12",
        postalCode: "40210",
        city: "Düsseldorf",
      },
    };

    it("produces EDIFACT envelope with UNB/UNH/UNT/UNZ", () => {
      const encoder = new EdifactEncoder(config);
      encoder.addPosition({
        lkNumber: "LK21",
        quantity: 2,
        unitCents: 2500,
        performedAt: new Date("2026-04-10T08:00:00Z"),
      });

      const result = encoder.build();

      expect(result.content).toContain("UNB+UNOC:3+111222333+102111222");
      expect(result.content).toContain("UNH+1+ELNW:1:0:IT");
      expect(result.content).toContain("UNT+");
      expect(result.content).toContain("UNZ+1+");
      expect(result.content.endsWith("'\r\n")).toBe(true);
    });

    it("includes all required SGB XI segments", () => {
      const encoder = new EdifactEncoder(config);
      encoder.addPosition({
        lkNumber: "LK21",
        quantity: 2,
        unitCents: 2500,
        performedAt: new Date("2026-04-10T08:00:00Z"),
      });

      const result = encoder.build();

      expect(result.content).toContain("FKT+01+07+111222333+102111222+20260410");
      expect(result.content).toContain("SND+111222333+Pflegedienst Orai NRW+202604");
      expect(result.content).toContain("REC+102111222+DAK Pflegekasse");
      expect(result.content).toContain("REC+13");
      expect(result.content).toContain("NAM+Müller+Gerta");
      expect(result.content).toContain("ADR+Hauptstraße+12");
      expect(result.content).toContain("PLZ+40210+Düsseldorf");
      expect(result.content).toContain("DOB+19420315");
      expect(result.content).toContain("VNR+M123456789");
    });

    it("includes SLF positions with correct calculations", () => {
      const encoder = new EdifactEncoder(config);
      encoder.addPosition({
        lkNumber: "LK21",
        quantity: 2,
        unitCents: 2500,
        performedAt: new Date("2026-04-10T08:00:00Z"),
      });

      const result = encoder.build();

      expect(result.content).toContain("SLF+LK21+2+2500+5000+20260410");
      expect(result.numPositions).toBe(1);
    });

    it("includes GES total and CHK checksum", () => {
      const encoder = new EdifactEncoder(config);
      encoder.addPosition({
        lkNumber: "LK21",
        quantity: 2,
        unitCents: 2500,
        performedAt: new Date("2026-04-10T08:00:00Z"),
      });

      const result = encoder.build();

      expect(result.content).toContain("GES+5000");
      expect(result.content).toContain("CHK+000001");
      expect(result.totalCents).toBe(5000);
    });

    it("optionally omits VNR when versichertenNummer is absent", () => {
      const cfgWithoutVnr = {
        ...config,
        patient: { ...config.patient, versichertenNummer: undefined },
      };
      const encoder = new EdifactEncoder(cfgWithoutVnr);
      encoder.addPosition({
        lkNumber: "LK21",
        quantity: 1,
        unitCents: 2500,
        performedAt: new Date("2026-04-10T08:00:00Z"),
      });

      const result = encoder.build();

      expect(result.content).not.toContain("VNR+");
    });

    it("escapes EDIFACT special characters in names", () => {
      const cfgWithSpecials = {
        ...config,
        senderName: "Pflege?+Service: Düsseldorf",
      };
      const encoder = new EdifactEncoder(cfgWithSpecials);
      encoder.addPosition({
        lkNumber: "LK21",
        quantity: 1,
        unitCents: 2500,
        performedAt: new Date("2026-04-10T08:00:00Z"),
      });

      const result = encoder.build();

      expect(result.content).toContain("Pflege??+Service?: Düsseldorf");
    });

    it("computes distinct SHA-256 checksum", () => {
      const encoder = new EdifactEncoder(config);
      encoder.addPosition({
        lkNumber: "LK21",
        quantity: 2,
        unitCents: 2500,
        performedAt: new Date("2026-04-10T08:00:00Z"),
      });

      const result = encoder.build();

      expect(result.checksum).toHaveLength(64);
      expect(result.checksum).toMatch(/^[a-f0-9]+$/);
    });

    it("handles multiple SLF positions", () => {
      const encoder = new EdifactEncoder(config);
      encoder.addPosition({
        lkNumber: "LK01",
        quantity: 4,
        unitCents: 3000,
        performedAt: new Date("2026-04-10T08:00:00Z"),
      });
      encoder.addPosition({
        lkNumber: "LK02",
        quantity: 6,
        unitCents: 1200,
        performedAt: new Date("2026-04-11T08:00:00Z"),
      });

      const result = encoder.build();

      expect(result.content).toContain("SLF+LK01+4+3000+12000+20260410");
      expect(result.content).toContain("SLF+LK02+6+1200+7200+20260411");
      expect(result.numPositions).toBe(2);
      expect(result.totalCents).toBe(12000 + 7200);
      expect(result.content).toContain("GES+19200");
      expect(result.content).toContain("CHK+000002");
    });

    it("handles date of birth as Date object", () => {
      const cfgWithDate = {
        ...config,
        patient: { ...config.patient, dateOfBirth: new Date("1942-03-15") },
      };
      const encoder = new EdifactEncoder(cfgWithDate);
      encoder.addPosition({
        lkNumber: "LK21",
        quantity: 1,
        unitCents: 2500,
        performedAt: new Date("2026-04-10T08:00:00Z"),
      });

      const result = encoder.build();

      expect(result.content).toContain("DOB+19420315");
    });
  });

  describe("buildEdifactExport (multi-claim batch)", () => {
    it("concatenates multiple interchanges for a batch", () => {
      const result = buildEdifactExport({
        claims: [
          {
            claimId: "CLAIM-1",
            config: {
              senderIK: "111222333",
              receiverIK: "102111222",
              senderName: "Orai Pflegedienst NRW",
              receiverName: "DAK Pflegekasse",
              billingPeriod: "202604",
              creationDate: "20260410",
              patient: {
                lastName: "Müller",
                firstName: "Gerta",
                dateOfBirth: "1942-03-15",
                versichertenNummer: "M123456789",
                street: "Hauptstraße",
                houseNumber: "12",
                postalCode: "40210",
                city: "Düsseldorf",
              },
            },
            positions: [
              {
                lkNumber: "LK21",
                quantity: 2,
                unitCents: 2500,
                performedAt: new Date("2026-04-10T08:00:00Z"),
              },
            ],
          },
          {
            claimId: "CLAIM-2",
            config: {
              senderIK: "111222333",
              receiverIK: "103555888",
              senderName: "Orai Pflegedienst NRW",
              receiverName: "AOK Pflegekasse",
              billingPeriod: "202604",
              creationDate: "20260410",
              patient: {
                lastName: "Schmidt",
                firstName: "Karl",
                dateOfBirth: "1938-11-22",
                versichertenNummer: "K987654321",
                street: "Ringstraße",
                houseNumber: "7",
                postalCode: "40233",
                city: "Düsseldorf",
              },
            },
            positions: [
              {
                lkNumber: "LK33",
                quantity: 1,
                unitCents: 1800,
                performedAt: new Date("2026-04-11T08:00:00Z"),
              },
            ],
          },
        ],
      });

      expect(result.interchangeCount).toBe(2);
      expect(result.totalPositions).toBe(2);
      expect(result.totalCents).toBe(5000 + 1800);
      expect(result.checksum).toHaveLength(64);
      expect(result.content).toContain("UNB+UNOC:3+111222333+102111222");
      expect(result.content).toContain("UNB+UNOC:3+111222333+103555888");
    });

    it("returns zero positions for empty claims", () => {
      const result = buildEdifactExport({ claims: [] });

      expect(result.interchangeCount).toBe(0);
      expect(result.totalPositions).toBe(0);
      expect(result.totalCents).toBe(0);
      expect(result.checksum).toHaveLength(64);
      expect(result.content).toBe("");
    });
  });
});
