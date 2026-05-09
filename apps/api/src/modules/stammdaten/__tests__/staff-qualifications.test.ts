import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { db, asTenantId, tenants, staff, eq } from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { StaffQualificationsService } from "../services/staff-qualifications.js";

let TENANT_ID: TenantId;
let STAFF_ID: string;

describe("StaffQualificationsService", () => {
  let service: StaffQualificationsService;

  beforeAll(async () => {
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Pflege Qual",
        slug: "test-qual-ci",
        bundesland: "NRW",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);

    const [staffMember] = await db
      .insert(staff)
      .values({
        tenantId: TENANT_ID,
        firstName: "Anna",
        lastName: "Pflegekraft",
        employmentType: "vollzeit",
      })
      .returning();
    STAFF_ID = staffMember!.id;

    service = new StaffQualificationsService(TENANT_ID);
  });

  afterAll(async () => {
    if (TENANT_ID) {
      await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
    }
  });

  let qualId: string;

  describe("create", () => {
    it("should create a qualification", async () => {
      const qual = await service.create(STAFF_ID, {
        qualificationName: "Pflegefachkraft",
        issuedAt: "2020-01-15",
        expiresAt: "2025-01-15",
        notes: "Examen bestanden",
      });

      expect(qual).toBeDefined();
      expect(qual.qualificationName).toBe("Pflegefachkraft");
      expect(qual.staffId).toBe(STAFF_ID);
      expect(qual.tenantId).toBe(TENANT_ID);
      qualId = qual.id;
    });
  });

  describe("list", () => {
    it("should list qualifications for staff member", async () => {
      const quals = await service.list(STAFF_ID);
      expect(quals.length).toBeGreaterThanOrEqual(1);
      expect(quals.some((q) => q.qualificationName === "Pflegefachkraft")).toBe(
        true,
      );
    });
  });

  describe("update", () => {
    it("should update a qualification", async () => {
      const updated = await service.update(qualId, STAFF_ID, {
        expiresAt: "2027-01-15",
        notes: "Verlängert",
      });

      expect(updated).not.toBeNull();
      expect(updated!.expiresAt).toBe("2027-01-15");
      expect(updated!.notes).toBe("Verlängert");
    });

    it("should return null for non-existent qualification", async () => {
      const result = await service.update("non-existent-id", STAFF_ID, {
        qualificationName: "test",
      });
      expect(result).toBeNull();
    });
  });

  describe("listExpiring", () => {
    it("should return qualifications expiring within given days", async () => {
      // Create a qualification expiring in 10 days
      const soon = new Date();
      soon.setDate(soon.getDate() + 10);
      await service.create(STAFF_ID, {
        qualificationName: "Ersthelfer",
        expiresAt: soon.toISOString().split("T")[0],
      });

      const expiring = await service.listExpiring(30);
      expect(expiring.some((q) => q.qualificationName === "Ersthelfer")).toBe(
        true,
      );
    });

    it("should not include qualifications expiring beyond the window", async () => {
      const farFuture = new Date();
      farFuture.setFullYear(farFuture.getFullYear() + 5);
      await service.create(STAFF_ID, {
        qualificationName: "FernQual",
        expiresAt: farFuture.toISOString().split("T")[0],
      });

      const expiring = await service.listExpiring(30);
      expect(expiring.some((q) => q.qualificationName === "FernQual")).toBe(
        false,
      );
    });
  });

  describe("delete", () => {
    it("should delete a qualification and return it", async () => {
      const deleted = await service.delete(qualId, STAFF_ID);
      expect(deleted).not.toBeNull();
      expect(deleted!.id).toBe(qualId);
    });
  });
});
