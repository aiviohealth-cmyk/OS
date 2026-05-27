import {
  asTenantId,
  careInterruptions,
  db,
  eq,
  kostentraeger,
  patientCarePeriods,
  patients,
  tenants,
} from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CareInterruptionsService } from "../services/care-interruptions.js";

let TENANT_ID: TenantId;
let TEST_PATIENT_ID: string;

describe("CareInterruptionsService", () => {
  let service: CareInterruptionsService;

  beforeAll(async () => {
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Pflegedienst",
        slug: `test-pflegedienst-int-${Date.now()}`,
        bundesland: "NRW",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);

    const [kt] = await db
      .insert(kostentraeger)
      .values({ tenantId: TENANT_ID, name: "Test AOK", type: "pflegekasse" })
      .returning();

    const [patient] = await db
      .insert(patients)
      .values({
        tenantId: TENANT_ID,
        firstName: "Max",
        lastName: "Mustermann",
        dateOfBirth: "1960-01-01",
        pflegeGrad: "pg2",
        kostentraegerId: kt!.id,
        street: "Hauptstr.",
        houseNumber: "1",
        postalCode: "10115",
        city: "Berlin",
      })
      .returning();
    TEST_PATIENT_ID = patient!.id;

    service = new CareInterruptionsService(TENANT_ID);
  });

  afterAll(async () => {
    if (TENANT_ID) {
      await db.delete(careInterruptions).where(eq(careInterruptions.patientId, TEST_PATIENT_ID));
      await db.delete(patientCarePeriods).where(eq(patientCarePeriods.patientId, TEST_PATIENT_ID));
      await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
    }
  });

  describe("create", () => {
    it("should create an interruption with valid data", async () => {
      const result = await service.create(TEST_PATIENT_ID, {
        type: "KRANKENHAUS",
        startDate: "2026-01-01",
        endDate: null,
        notes: "Test interruption",
      });

      expect(result).toBeDefined();
      expect(result?.type).toBe("KRANKENHAUS");
      expect(result?.startDate).toBe("2026-01-01");
      expect(result?.endDate).toBeNull();
    });

    it("should throw error when end_date is before start_date", async () => {
      await expect(
        service.create(TEST_PATIENT_ID, {
          type: "URLAUB_KLIENT",
          startDate: "2026-06-15",
          endDate: "2026-06-01",
          notes: null,
        })
      ).rejects.toThrow("end_date must be after start_date");
    });

    it("should throw error when creating second active interruption", async () => {
      // Close any open interruption left by previous tests
      const prior = await service.getActiveInterruption(TEST_PATIENT_ID);
      if (prior)
        await service.update(prior.id, TEST_PATIENT_ID, {
          endDate: "2026-01-31",
        });

      await service.create(TEST_PATIENT_ID, {
        type: "REHABILITATION",
        startDate: "2026-02-01",
        endDate: null,
      });

      await expect(
        service.create(TEST_PATIENT_ID, {
          type: "KRANKENHAUS",
          startDate: "2026-02-15",
          endDate: null,
        })
      ).rejects.toThrow("Patient already has an active interruption");
    });
  });

  describe("getActiveInterruption", () => {
    it("should return active interruption", async () => {
      const result = await service.getActiveInterruption(TEST_PATIENT_ID);
      expect(result).toBeDefined();
      expect(result?.endDate).toBeNull();
    });

    it("should return null for patient without active interruption", async () => {
      const [testPatient] = await db
        .insert(patients)
        .values({
          tenantId: TENANT_ID,
          firstName: "Test",
          lastName: "Patient",
          dateOfBirth: "1970-01-01",
          pflegeGrad: "pg1",
          kostentraegerId: (await db.query.kostentraeger.findFirst())?.id,
          street: "Teststr.",
          houseNumber: "1",
          postalCode: "10115",
          city: "Berlin",
        })
        .returning();

      const result = await service.getActiveInterruption(testPatient!.id);
      expect(result).toBeNull();
    });
  });

  describe("update", () => {
    it("should update interruption end date (Wiederaufnahme)", async () => {
      // Close any open interruption left by prior describe blocks
      const prior = await service.getActiveInterruption(TEST_PATIENT_ID);
      if (prior)
        await service.update(prior.id, TEST_PATIENT_ID, {
          endDate: "2026-02-28",
        });

      const created = await service.create(TEST_PATIENT_ID, {
        type: "KURZZEITPFLEGE",
        startDate: "2026-03-01",
        endDate: null,
      });

      const updated = await service.update(created!.id, TEST_PATIENT_ID, {
        endDate: "2026-03-14",
      });

      expect(updated?.endDate).toBe("2026-03-14");
    });
  });

  describe("delete", () => {
    it("should delete interruption", async () => {
      const created = await service.create(TEST_PATIENT_ID, {
        type: "SONSTIGES",
        startDate: "2026-04-01",
        endDate: "2026-04-07",
      });

      const deleted = await service.delete(created!.id, TEST_PATIENT_ID);
      expect(deleted).toBe(true);

      const interruptions = await service.listByPatientId(TEST_PATIENT_ID);
      const stillExists = interruptions.some((i) => i.id === created!.id);
      expect(stillExists).toBe(false);
    });
  });

  describe("getCareHistory", () => {
    it("should return care history with billingBlocked flag", async () => {
      const history = await service.getCareHistory(TEST_PATIENT_ID);

      expect(history).toBeDefined();
      expect(history.interruptions).toBeDefined();
      expect(Array.isArray(history.interruptions)).toBe(true);
    });

    it("should set billingBlocked to true for KRANKENHAUS", async () => {
      const [testPatient] = await db
        .insert(patients)
        .values({
          tenantId: TENANT_ID,
          firstName: "Billing",
          lastName: "Test",
          dateOfBirth: "1980-01-01",
          pflegeGrad: "pg3",
          kostentraegerId: (await db.query.kostentraeger.findFirst())?.id,
          street: "Billingstr.",
          houseNumber: "1",
          postalCode: "10115",
          city: "Berlin",
        })
        .returning();

      await service.create(testPatient!.id, {
        type: "KRANKENHAUS",
        startDate: "2026-05-01",
        endDate: null,
      });

      const history = await service.getCareHistory(testPatient!.id);
      expect(history.billingBlocked).toBe(true);
    });
  });
});
