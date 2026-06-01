import { asTenantId, db, eq, kostentraeger, tenants } from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PatientCreate } from "../../../schemas/stammdaten.js";
import { PatientsService } from "../services/patients.js";

let TENANT_ID: TenantId;
let KOSTENTRAEGER_ID: string;

describe("PatientsService", () => {
  let service: PatientsService;

  beforeAll(async () => {
    // Insert test tenant
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Pflegedienst",
        slug: "test-pflegedienst-ci",
        bundesland: "NRW",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);

    // Insert test kostentraeger scoped to tenant
    const [kt] = await db
      .insert(kostentraeger)
      .values({ tenantId: TENANT_ID, name: "Test AOK", type: "pflegekasse" })
      .returning();
    KOSTENTRAEGER_ID = kt!.id;

    service = new PatientsService(TENANT_ID);
  });

  afterAll(async () => {
    // Cascade delete via tenant (patients + kostentraeger cascade)
    if (TENANT_ID) {
      await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
    }
  });

  describe("create", () => {
    it("should create a patient with valid data", async () => {
      const patientData: PatientCreate = {
        firstName: "Test",
        lastName: "Patient",
        dateOfBirth: "1945-06-15",
        gender: "male",
        pflegeGrad: "pg3",
        kostentraegerId: KOSTENTRAEGER_ID,
        street: "Test Street",
        houseNumber: "1",
        postalCode: "40210",
        city: "Düsseldorf",
        phone: "+491234567890",
        email: "test@example.com",
      };

      const result = await service.create(patientData);

      expect(result).toBeDefined();
      expect(result!.firstName).toBe("Test");
      expect(result!.lastName).toBe("Patient");
      expect(result!.tenantId).toBe(TENANT_ID);
    });
  });

  describe("findById", () => {
    it("should find patient by ID", async () => {
      const patientData: PatientCreate = {
        firstName: "FindMe",
        lastName: "Test",
        dateOfBirth: "1950-01-01",
        pflegeGrad: "pg2",
        kostentraegerId: KOSTENTRAEGER_ID,
        street: "Test Street",
        houseNumber: "1",
        postalCode: "40210",
        city: "Düsseldorf",
      };

      const created = await service.create(patientData);
      const found = await service.findById(created!.id);

      expect(found).toBeDefined();
      expect(found?.id).toBe(created!.id);
      expect(found?.firstName).toBe("FindMe");
    });

    it("should return undefined for non-existent patient", async () => {
      const found = await service.findById("non-existent-id");
      expect(found).toBeUndefined();
    });
  });

  describe("list", () => {
    it("should list patients with pagination", async () => {
      for (let i = 0; i < 3; i++) {
        await service.create({
          firstName: `Patient${i}`,
          lastName: "Test",
          dateOfBirth: "1945-01-01",
          pflegeGrad: "pg1",
          kostentraegerId: KOSTENTRAEGER_ID,
          street: "Test Street",
          houseNumber: "1",
          postalCode: "40210",
          city: "Test City",
        });
      }

      const result = await service.list(1, 10);

      expect(result.data).toBeDefined();
      expect(result.total).toBeGreaterThanOrEqual(3);
      expect(Array.isArray(result.data)).toBe(true);
    });

    it("should filter by status", async () => {
      const result = await service.list(1, 10, { status: "active" });

      expect(result.data.every((p) => p.status === "active")).toBe(true);
    });

    it("should search by name", async () => {
      await service.create({
        firstName: "UniqueSearch",
        lastName: "Term",
        dateOfBirth: "1945-01-01",
        pflegeGrad: "pg1",
        kostentraegerId: KOSTENTRAEGER_ID,
        street: "Test Street",
        houseNumber: "1",
        postalCode: "40210",
        city: "Test City",
      });

      const result = await service.list(1, 10, { search: "UniqueSearch" });

      expect(result.data.some((p) => p.firstName.includes("UniqueSearch"))).toBe(true);
    });
  });

  describe("update", () => {
    it("should update patient with valid data", async () => {
      const created = await service.create({
        firstName: "UpdateTest",
        lastName: "Before",
        dateOfBirth: "1945-01-01",
        pflegeGrad: "pg1",
        kostentraegerId: KOSTENTRAEGER_ID,
        street: "Old Street",
        houseNumber: "1",
        postalCode: "40210",
        city: "Test City",
      });

      const updated = await service.update(created!.id, {
        lastName: "After",
        street: "New Street",
      });

      expect(updated?.lastName).toBe("After");
      expect(updated?.street).toBe("New Street");
      expect(updated?.firstName).toBe("UpdateTest");
    });
  });

  describe("softDelete", () => {
    it("should soft delete patient", async () => {
      const created = await service.create({
        firstName: "DeleteTest",
        lastName: "Patient",
        dateOfBirth: "1945-01-01",
        pflegeGrad: "pg1",
        kostentraegerId: KOSTENTRAEGER_ID,
        street: "Test Street",
        houseNumber: "1",
        postalCode: "40210",
        city: "Test City",
      });

      await service.softDelete(created!.id);

      const list = await service.list(1, 10);
      const found = list.data.find((p) => p.id === created!.id);
      expect(found).toBeUndefined();
    });
  });

  describe("auto-derivation", () => {
    it("should derive gender from salutation on create", async () => {
      const created = await service.create({
        firstName: "AutoDerive",
        lastName: "Test",
        dateOfBirth: "1945-01-01",
        salutation: "herr",
        pflegeGrad: "pg1",
        kostentraegerId: KOSTENTRAEGER_ID,
        street: "Test Street",
        houseNumber: "1",
        postalCode: "40210",
        city: "Test City",
      });

      expect(created?.gender).toBe("male");
      expect(created?.salutation).toBe("herr");
    });

    it("should derive salutation from gender on create", async () => {
      const created = await service.create({
        firstName: "AutoDerive",
        lastName: "Test2",
        dateOfBirth: "1945-01-01",
        gender: "female",
        pflegeGrad: "pg1",
        kostentraegerId: KOSTENTRAEGER_ID,
        street: "Test Street",
        houseNumber: "1",
        postalCode: "40210",
        city: "Test City",
      });

      expect(created?.salutation).toBe("frau");
      expect(created?.gender).toBe("female");
    });

    it("should derive gender from salutation on update", async () => {
      const created = await service.create({
        firstName: "UpdateTest",
        lastName: "Before",
        dateOfBirth: "1945-01-01",
        pflegeGrad: "pg1",
        kostentraegerId: KOSTENTRAEGER_ID,
        street: "Test Street",
        houseNumber: "1",
        postalCode: "40210",
        city: "Test City",
      });

      const updated = await service.update(created!.id, {
        salutation: "herr",
      });

      expect(updated?.gender).toBe("male");
      expect(updated?.salutation).toBe("herr");
    });

    it("should derive salutation from gender on update", async () => {
      const created = await service.create({
        firstName: "UpdateTest",
        lastName: "Before",
        dateOfBirth: "1945-01-01",
        pflegeGrad: "pg1",
        kostentraegerId: KOSTENTRAEGER_ID,
        street: "Test Street",
        houseNumber: "1",
        postalCode: "40210",
        city: "Test City",
      });

      const updated = await service.update(created!.id, {
        gender: "female",
      });

      expect(updated?.salutation).toBe("frau");
      expect(updated?.gender).toBe("female");
    });
  });
});
