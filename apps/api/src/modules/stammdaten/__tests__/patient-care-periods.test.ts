import {
  asTenantId,
  db,
  eq,
  kostentraeger,
  patientCarePeriods,
  patients,
  tenants,
} from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PatientCarePeriodsService } from "../services/patient-care-periods.js";

let TENANT_ID: TenantId;
let TEST_PATIENT_ID: string;

describe("PatientCarePeriodsService", () => {
  let service: PatientCarePeriodsService;

  beforeAll(async () => {
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Pflegedienst",
        slug: "test-pflegedienst-care-periods-ci",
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

    service = new PatientCarePeriodsService(TENANT_ID);
  });

  afterAll(async () => {
    if (TENANT_ID) {
      await db.delete(patientCarePeriods).where(eq(patientCarePeriods.patientId, TEST_PATIENT_ID));
      await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
    }
  });

  describe("create", () => {
    it("should create a care period with valid data", async () => {
      const result = await service.create(TEST_PATIENT_ID, {
        startDate: "2026-01-01",
        endDate: null,
        reasonForInterruption: null,
      });

      expect(result).toBeDefined();
      expect(result?.startDate).toBe("2026-01-01");
      expect(result?.endDate).toBeNull();
    });

    it("should throw error when end_date is before start_date", async () => {
      await expect(
        service.create(TEST_PATIENT_ID, {
          startDate: "2026-06-15",
          endDate: "2026-06-01",
          reasonForInterruption: null,
        })
      ).rejects.toThrow("end_date must be after start_date");
    });
  });

  describe("listByPatientId", () => {
    it("should return care periods for patient", async () => {
      const result = await service.listByPatientId(TEST_PATIENT_ID);
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe("update", () => {
    it("should update care period end date", async () => {
      // Use a historical closed period to avoid conflicting with the open-ended 2026-01-01 period
      const created = await service.create(TEST_PATIENT_ID, {
        startDate: "2025-01-01",
        endDate: "2025-06-30",
      });

      const updated = await service.update(created!.id, TEST_PATIENT_ID, {
        endDate: "2025-09-01",
      });

      expect(updated?.endDate).toBe("2025-09-01");
    });
  });
});
