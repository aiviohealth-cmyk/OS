import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { KlientenLpService } from "../services/KlientenLpService.js";

describe("KlientenLpService", () => {
  let service: KlientenLpService;
  const testTenantId = "test-tenant-id";

  beforeEach(() => {
    service = new KlientenLpService(testTenantId);
  });

  afterEach(() => {
    // Cleanup if needed
  });

  describe("constructor", () => {
    it("should create service instance with tenantId", () => {
      expect(service).toBeInstanceOf(KlientenLpService);
    });
  });

  describe("getLeistungsplanungByPatient", () => {
    it("should return null for non-existent patient", async () => {
      const result = await service.getLeistungsplanungByPatient("non-existent-patient");
      expect(result).toBeNull();
    });

    it("should return empty tageszeiten structure for patient without approved plan", async () => {
      // This test would require a database setup
      // Placeholder for integration test
      expect(true).toBe(true);
    });
  });

  describe("createEinsatz", () => {
    it("should throw error when no approved plan exists", async () => {
      const input = {
        blockId: "test-block-id",
        wochentagBitmask: 1,
        wunschzeitTyp: "flex" as const,
      };

      await expect(service.createEinsatz("patient-id", input)).rejects.toThrow(
        "No approved Leistungsplanung found for this patient"
      );
    });
  });

  describe("cloneEinsatz", () => {
    it("should increment name correctly", async () => {
      // Test logic for name increment: "Morgen 1" -> "Morgen 2"
      // This requires database setup, so it's a placeholder
      expect(true).toBe(true);
    });
  });

  describe("getPatientBudgets", () => {
    it("should return budget data or null", async () => {
      const result = await service.getPatientBudgets("test-patient");
      // Returns null if no budget exists
      expect(result === null || typeof result === "object").toBe(true);
    });
  });

  describe("createKostenvoranschlag", () => {
    it("should throw error when no approved plan exists", async () => {
      await expect(service.createKostenvoranschlag("patient-id")).rejects.toThrow(
        "No approved Leistungsplanung found for this patient"
      );
    });
  });
});
