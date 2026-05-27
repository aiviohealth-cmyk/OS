import { asTenantId, db, eq, kostentraeger as kostentraegerTable, tenants } from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { KostentraegerService } from "../services/kostentraeger.js";

let TENANT_ID: TenantId;

describe("KostentraegerService", () => {
  let service: KostentraegerService;

  beforeAll(async () => {
    // Insert test tenant
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Kostentraeger Tenant",
        slug: "test-kostentraeger-ci",
        bundesland: "NRW",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);

    service = new KostentraegerService(TENANT_ID);

    // Insert test data
    await db.insert(kostentraegerTable).values([
      {
        tenantId: TENANT_ID,
        name: "AOK Nordrhein",
        ikNummer: "123456789",
        type: "pflegekasse",
        active: true,
      },
      {
        tenantId: TENANT_ID,
        name: "AOK Westfalen-Lippe",
        ikNummer: "987654321",
        type: "pflegekasse",
        active: true,
      },
      {
        tenantId: TENANT_ID,
        name: "TK Techniker Krankenkasse",
        ikNummer: "111222333",
        type: "krankenversicherung",
        active: true,
      },
      {
        tenantId: TENANT_ID,
        name: "Sozialhilfe Düsseldorf",
        ikNummer: null,
        type: "sozialhilfe",
        active: true,
      },
    ]);
  });

  afterAll(async () => {
    // Cascade delete via tenant
    if (TENANT_ID) {
      await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
    }
  });

  describe("list", () => {
    it("should list kostentraeger with default pagination", async () => {
      const result = await service.list();

      expect(result.data).toBeDefined();
      expect(result.data.length).toBeGreaterThanOrEqual(4);
      expect(result.total).toBeGreaterThanOrEqual(4);
    });

    it("should respect limit parameter", async () => {
      const result = await service.list(1, 2);

      expect(result.data.length).toBe(2);
      expect(result.total).toBeGreaterThanOrEqual(4);
    });

    it("should search by name (ILIKE)", async () => {
      const result = await service.list(1, 10, { search: "AOK" });

      expect(result.data.length).toBeGreaterThanOrEqual(2);
      expect(result.data.every((item) => item.name.toLowerCase().includes("aok"))).toBe(true);
    });

    it("should search by ikNummer (ILIKE)", async () => {
      const result = await service.list(1, 10, { search: "123456" });

      expect(result.data.length).toBeGreaterThanOrEqual(1);
      expect(result.data.some((item) => item.ikNummer?.includes("123456"))).toBe(true);
    });

    it("should filter by type", async () => {
      const result = await service.list(1, 10, { type: "pflegekasse" });

      expect(result.data.every((item) => item.type === "pflegekasse")).toBe(true);
    });

    it("should filter by active status", async () => {
      const result = await service.list(1, 10, { active: true });

      expect(result.data.every((item) => item.active === true)).toBe(true);
    });
  });

  describe("list - autocomplete format", () => {
    it("should return data with id, name, ikNummer, type fields", async () => {
      const result = await service.list(1, 10, { search: "AOK" });

      expect(result.data).toBeDefined();
      expect(result.data.length).toBeGreaterThan(0);

      const first = result.data[0];
      expect(first).toHaveProperty("id");
      expect(first).toHaveProperty("name");
      expect(first).toHaveProperty("ikNummer");
      expect(first).toHaveProperty("type");
    });
  });

  describe("findById", () => {
    it("should find kostentraeger by id", async () => {
      const created = await db
        .insert(kostentraegerTable)
        .values({ tenantId: TENANT_ID, name: "FindTest", type: "pflegekasse" })
        .returning();

      const found = await service.findById(created[0].id);

      expect(found).toBeDefined();
      expect(found?.name).toBe("FindTest");
    });

    it("should return undefined for non-existent id", async () => {
      const found = await service.findById("non-existent-id");

      expect(found).toBeUndefined();
    });
  });

  describe("findByIkNummer", () => {
    it("should find kostentraeger by ikNummer", async () => {
      const found = await service.findByIkNummer("123456789");

      expect(found).toBeDefined();
      expect(found?.name).toBe("AOK Nordrhein");
    });

    it("should return undefined for non-existent ikNummer", async () => {
      const found = await service.findByIkNummer("999999999");

      expect(found).toBeUndefined();
    });
  });

  describe("create", () => {
    it("should create kostentraeger with valid data", async () => {
      const data = {
        name: "New Kostentraeger",
        ikNummer: "555666777",
        type: "pflegekasse" as const,
      };

      const result = await service.create(data);

      expect(result).toBeDefined();
      expect(result?.name).toBe("New Kostentraeger");
      expect(result?.ikNummer).toBe("555666777");
    });
  });

  describe("update", () => {
    it("should update kostentraeger", async () => {
      const created = await db
        .insert(kostentraegerTable)
        .values({
          tenantId: TENANT_ID,
          name: "UpdateTest",
          type: "pflegekasse",
        })
        .returning();

      const updated = await service.update(created[0].id, {
        name: "Updated Name",
      });

      expect(updated).toBeDefined();
      expect(updated?.name).toBe("Updated Name");
    });
  });

  describe("updateActive", () => {
    it("should toggle active status", async () => {
      const created = await db
        .insert(kostentraegerTable)
        .values({
          tenantId: TENANT_ID,
          name: "ActiveTest",
          type: "pflegekasse",
          active: true,
        })
        .returning();

      const updated = await service.updateActive(created[0].id, false);

      expect(updated).toBeDefined();
      expect(updated?.active).toBe(false);
    });
  });
});
