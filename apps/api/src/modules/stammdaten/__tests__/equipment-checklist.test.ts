import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  db,
  asTenantId,
  tenants,
  kostentraeger,
  patients,
  eq,
  equipmentChecklist,
} from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { EquipmentChecklistService } from "../services/equipment-checklists.js";

let TENANT_ID: TenantId;
let TEST_PATIENT_ID: string;

describe("EquipmentChecklistService", () => {
  let service: EquipmentChecklistService;

  beforeAll(async () => {
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Pflegedienst",
        slug: "test-pflegedienst-equipment-ci",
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

    service = new EquipmentChecklistService(TENANT_ID);
  });

  afterAll(async () => {
    if (TENANT_ID) {
      await db.delete(equipmentChecklist).where(eq(equipmentChecklist.clientId, TEST_PATIENT_ID));
      await db.delete(patients).where(eq(patients.id, TEST_PATIENT_ID));
      await db.delete(kostentraeger).where(eq(kostentraeger.tenantId, TENANT_ID));
      await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
    }
  });

  describe("getChecklist", () => {
    it("should return empty array for patient with no equipment", async () => {
      const result = await service.getChecklist(TEST_PATIENT_ID);
      expect(result).toEqual([]);
    });
  });

  describe("upsertItem", () => {
    it("should create a new equipment item", async () => {
      const result = await service.upsertItem(TEST_PATIENT_ID, "wheelchair", {
        status: "present",
        notes: "Test wheelchair",
      });

      expect(result).toBeDefined();
      expect(result.equipmentType).toBe("wheelchair");
      expect(result.status).toBe("present");
      expect(result.notes).toBe("Test wheelchair");
    });

    it("should update existing equipment item", async () => {
      const result = await service.upsertItem(TEST_PATIENT_ID, "wheelchair", {
        status: "applied",
        notes: "Updated notes",
      });

      expect(result).toBeDefined();
      expect(result.equipmentType).toBe("wheelchair");
      expect(result.status).toBe("applied");
      expect(result.notes).toBe("Updated notes");
    });

    it("should default status to missing if not provided", async () => {
      const result = await service.upsertItem(TEST_PATIENT_ID, "walker", {
        notes: "New walker",
      });

      expect(result).toBeDefined();
      expect(result.equipmentType).toBe("walker");
      expect(result.status).toBe("missing");
    });
  });

  describe("updateItems", () => {
    it("should update multiple items", async () => {
      const items = [
        { equipmentType: "commode", status: "present" as const, notes: "Commode note" },
        { equipmentType: "shower_chair", status: "missing" as const },
      ];

      const result = await service.updateItems(TEST_PATIENT_ID, items);

      expect(result).toHaveLength(2);
      expect(result.map((i) => i.equipmentType)).toContain("commode");
      expect(result.map((i) => i.equipmentType)).toContain("shower_chair");
    });

    it("should skip items without equipmentType", async () => {
      const items = [
        { status: "present" as const },
        { equipmentType: "bed", status: "present" as const },
      ];

      const result = await service.updateItems(TEST_PATIENT_ID, items as any);

      expect(result).toHaveLength(1);
      expect(result[0]?.equipmentType).toBe("bed");
    });
  });

  describe("getChecklist with data", () => {
    it("should return all equipment items for patient", async () => {
      const result = await service.getChecklist(TEST_PATIENT_ID);
      expect(result.length).toBeGreaterThan(0);
      expect(result.map((i) => i.equipmentType)).toContain("wheelchair");
    });
  });
});
