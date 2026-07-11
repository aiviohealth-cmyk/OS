import { db, eq, holdings, tenants } from "@orai/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { holdingsService } from "../services/holdings.js";

let TEST_HOLDING_ID: string;

describe("Holdings Service — IK-Check & Create-Mandant", () => {
  beforeAll(async () => {
    const [holding] = await db.insert(holdings).values({ name: "Test Holding IK" }).returning();
    TEST_HOLDING_ID = holding!.id;
  });

  afterAll(async () => {
    await db.delete(tenants).where(eq(tenants.holdingId, TEST_HOLDING_ID));
    if (TEST_HOLDING_ID) {
      await db.delete(holdings).where(eq(holdings.id, TEST_HOLDING_ID));
    }
  });

  describe("ikCheck", () => {
    it("should return available:true for unused IK", async () => {
      const result = await holdingsService.ikCheck("999999999");
      expect(result).toEqual({ available: true });
    });

    it("should return available:false for already assigned IK", async () => {
      await db.insert(tenants).values({
        name: "Existing Tenant",
        slug: "existing-ik-test",
        bundesland: "NRW",
        ikNummer: "888888888",
        holdingId: TEST_HOLDING_ID,
      } as any);

      const result = await holdingsService.ikCheck("888888888");
      expect(result).toEqual({ available: false });
    });
  });

  describe("createMandant", () => {
    it("should create a tenant with holdingId and ikNummer", async () => {
      const mandant = await holdingsService.createMandant(TEST_HOLDING_ID, {
        name: "Neuer Pflegedienst",
        ikNummer: "777777777",
        bundesland: "NRW",
        strasse: "Teststr. 1",
        plz: "40210",
        ort: "Düsseldorf",
      });

      expect(mandant).toBeDefined();
      expect(mandant.id).toBeDefined();
      expect(mandant.name).toBe("Neuer Pflegedienst");
      expect(mandant.ikNummer).toBe("777777777");
      expect(mandant.bundesland).toBe("NRW");
      expect(mandant.holdingId).toBe(TEST_HOLDING_ID);
      expect(mandant.active).toBe(true);
      expect(mandant.slug).toMatch(/^neuer-pflegedienst-[a-f0-9]{8}$/);
    });

    it("should create a tenant with optional fields", async () => {
      const mandant = await holdingsService.createMandant(TEST_HOLDING_ID, {
        name: "Pflegedienst Mitte",
        ikNummer: "666666666",
        bundesland: "HE",
        adminEmail: "admin@test.example",
      });

      expect(mandant).toBeDefined();
      expect(mandant.name).toBe("Pflegedienst Mitte");
      expect(mandant.ikNummer).toBe("666666666");
      expect(mandant.bundesland).toBe("HE");
      expect(mandant.holdingId).toBe(TEST_HOLDING_ID);
      expect(mandant.slug).toMatch(/^pflegedienst-mitte-[a-f0-9]{8}$/);
    });
  });

  describe("IK-Nummer uniqueness", () => {
    it("should allow duplicate IK check to return false after creation", async () => {
      const result = await holdingsService.ikCheck("777777777");
      expect(result).toEqual({ available: false });
    });

    it("should return available:true for a different unused IK", async () => {
      const result = await holdingsService.ikCheck("111111111");
      expect(result).toEqual({ available: true });
    });
  });
});
