import { asTenantId, db, doctors, doctorsDirectory, tenants } from "@orai/db";
import type { TenantId } from "@orai/db";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DoctorsService } from "../services/doctors.js";

describe("Doctors Sync", () => {
  let testTenantId: TenantId;
  const testDirectoryDoctor = {
    lanr: "123456789",
    bsnr: "987654321",
    vorname: "Test",
    nachname: "Arzt",
    fachgebiet: "Allgemeinmedizin",
    praxisName: "Test Praxis",
    street: "Musterstraße 1",
    postalCode: "10115",
    city: "Berlin",
    phone: "030-12345678",
    bundesland: "Berlin",
  };

  beforeAll(async () => {
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Arzt-Sync Pflegedienst",
        slug: "test-arzt-sync-ci",
        bundesland: "NRW",
      })
      .returning();
    testTenantId = asTenantId(tenant!.id);

    await db.delete(doctorsDirectory).where(eq(doctorsDirectory.lanr, testDirectoryDoctor.lanr));
    await db.insert(doctorsDirectory).values(testDirectoryDoctor);
  });

  afterAll(async () => {
    await db.delete(doctorsDirectory).where(eq(doctorsDirectory.lanr, testDirectoryDoctor.lanr));
    if (testTenantId) {
      await db.delete(tenants).where(eq(tenants.id, testTenantId));
    }
  });

  describe("computeSyncDiff", () => {
    it("should return not_found when doctor has no LANR", async () => {
      const service = new DoctorsService(testTenantId);
      const [doctor] = await db
        .insert(doctors)
        .values({
          tenantId: testTenantId,
          lanr: null,
          nachname: "Test",
          vorname: "Doctor",
        })
        .returning();

      try {
        const result = await service.computeSyncDiff(doctor!.id);
        expect(result.syncStatus).toBe("not_found");
        expect(result.message).toContain("No LANR");
      } finally {
        await db.delete(doctors).where(eq(doctors.id, doctor!.id));
      }
    });

    it("should return not_found when LANR not in directory", async () => {
      const service = new DoctorsService(testTenantId);
      const [doctor] = await db
        .insert(doctors)
        .values({
          tenantId: testTenantId,
          lanr: "999999999",
          nachname: "Test",
          vorname: "Doctor",
        })
        .returning();

      try {
        const result = await service.computeSyncDiff(doctor!.id);
        expect(result.syncStatus).toBe("not_found");
        expect(result.message).toContain("not found");
      } finally {
        await db.delete(doctors).where(eq(doctors.id, doctor!.id));
      }
    });

    it("should return in_sync when tenant data matches directory", async () => {
      const service = new DoctorsService(testTenantId);
      const [doctor] = await db
        .insert(doctors)
        .values({
          tenantId: testTenantId,
          lanr: testDirectoryDoctor.lanr,
          nachname: testDirectoryDoctor.nachname,
          vorname: testDirectoryDoctor.vorname,
          strasse: testDirectoryDoctor.street,
          plz: testDirectoryDoctor.postalCode,
          ort: testDirectoryDoctor.city,
        })
        .returning();

      try {
        const result = await service.computeSyncDiff(doctor!.id);
        expect(result.inSync).toBe(true);
        expect(result.syncStatus).toBe("in_sync");
        expect(result.diff).toHaveLength(0);
      } finally {
        await db.delete(doctors).where(eq(doctors.id, doctor!.id));
      }
    });

    it("should return out_of_sync with diff when data differs", async () => {
      const service = new DoctorsService(testTenantId);
      const [doctor] = await db
        .insert(doctors)
        .values({
          tenantId: testTenantId,
          lanr: testDirectoryDoctor.lanr,
          nachname: "Different",
          vorname: "Name",
          strasse: "Other Street",
          plz: "99999",
          ort: "Other City",
        })
        .returning();

      try {
        const result = await service.computeSyncDiff(doctor!.id);
        expect(result.inSync).toBe(false);
        expect(result.syncStatus).toBe("out_of_sync");
        expect(result.diff.length).toBeGreaterThan(0);
      } finally {
        await db.delete(doctors).where(eq(doctors.id, doctor!.id));
      }
    });
  });

  describe("syncFromDirectory", () => {
    it("should sync data from directory to tenant", async () => {
      const service = new DoctorsService(testTenantId);
      const [doctor] = await db
        .insert(doctors)
        .values({
          tenantId: testTenantId,
          lanr: testDirectoryDoctor.lanr,
          nachname: "Old Name",
          vorname: "Old Vorname",
          strasse: "Old Street",
          plz: "12345",
          ort: "Old City",
        })
        .returning();

      try {
        const updated = await service.syncFromDirectory(doctor!.id);
        expect(updated.nachname).toBe(testDirectoryDoctor.nachname);
        expect(updated.vorname).toBe(testDirectoryDoctor.vorname);
        expect(updated.strasse).toBe(testDirectoryDoctor.street);
        expect(updated.plz).toBe(testDirectoryDoctor.postalCode);
        expect(updated.ort).toBe(testDirectoryDoctor.city);
      } finally {
        await db.delete(doctors).where(eq(doctors.id, doctor!.id));
      }
    });

    it("should throw error when doctor has no LANR", async () => {
      const service = new DoctorsService(testTenantId);
      const [doctor] = await db
        .insert(doctors)
        .values({
          tenantId: testTenantId,
          lanr: null,
          nachname: "Test",
          vorname: "Doctor",
        })
        .returning();

      try {
        await expect(service.syncFromDirectory(doctor!.id)).rejects.toThrow(
          "Cannot sync: Doctor has no LANR"
        );
      } finally {
        await db.delete(doctors).where(eq(doctors.id, doctor!.id));
      }
    });

    it("should throw error when LANR not found in directory", async () => {
      const service = new DoctorsService(testTenantId);
      const [doctor] = await db
        .insert(doctors)
        .values({
          tenantId: testTenantId,
          lanr: "888888888",
          nachname: "Test",
          vorname: "Doctor",
        })
        .returning();

      try {
        await expect(service.syncFromDirectory(doctor!.id)).rejects.toThrow(
          "No matching entry found in central directory"
        );
      } finally {
        await db.delete(doctors).where(eq(doctors.id, doctor!.id));
      }
    });
  });
});
