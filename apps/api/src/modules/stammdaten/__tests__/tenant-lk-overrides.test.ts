import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from "vitest";
import {
  db,
  asTenantId,
  tenants,
  leistungskomplexe,
  tenantLeistungskomplexOverrides,
  eq,
} from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { LeistungskomplexeService } from "../services/leistungskomplexe.js";

let TENANT_ID: TenantId;
let LK_ID: string;
let LK_BASE_TIME: number;

describe("LeistungskomplexeService — tenant LK time overrides", () => {
  let service: LeistungskomplexeService;

  beforeAll(async () => {
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Pflegedienst LK Override",
        slug: `test-lk-override-${Date.now()}`,
        bundesland: "NRW",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);

    // Grab any NRW catalog entry to use as a fixture
    const [lk] = await db
      .select()
      .from(leistungskomplexe)
      .where(eq(leistungskomplexe.bundesland, "NRW"))
      .limit(1);

    if (!lk) throw new Error("No NRW leistungskomplexe in catalog — run DB seeds first");
    LK_ID = lk.id;
    LK_BASE_TIME = lk.timeMinutes;

    service = new LeistungskomplexeService();
  });

  afterAll(async () => {
    if (TENANT_ID) {
      await db
        .delete(tenantLeistungskomplexOverrides)
        .where(eq(tenantLeistungskomplexOverrides.tenantId, TENANT_ID));
      await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
    }
  });

  beforeEach(async () => {
    // Ensure no leftover overrides from a previous test affect this run
    await db
      .delete(tenantLeistungskomplexOverrides)
      .where(eq(tenantLeistungskomplexOverrides.tenantId, TENANT_ID));
  });

  afterEach(async () => {
    // Clean up overrides created during this test
    await db
      .delete(tenantLeistungskomplexOverrides)
      .where(eq(tenantLeistungskomplexOverrides.tenantId, TENANT_ID));
  });

  describe("getEffectiveTimeMinutes", () => {
    it("returns base catalog timeMinutes when no override exists", async () => {
      const result = await service.getEffectiveTimeMinutes(LK_ID, TENANT_ID);
      expect(result).toBe(LK_BASE_TIME);
    });

    it("returns customTimeMinutes when an override is set", async () => {
      await db.insert(tenantLeistungskomplexOverrides).values({
        tenantId: TENANT_ID,
        lkId: LK_ID,
        customTimeMinutes: 99,
      });

      const result = await service.getEffectiveTimeMinutes(LK_ID, TENANT_ID);
      expect(result).toBe(99);
    });

    it("returns base time after override is removed (isolation check)", async () => {
      // No override inserted in this test — beforeEach guarantees clean state
      const result = await service.getEffectiveTimeMinutes(LK_ID, TENANT_ID);
      expect(result).toBe(LK_BASE_TIME);
    });

    it("returns 0 for a non-existent LK id", async () => {
      const result = await service.getEffectiveTimeMinutes(
        "00000000-0000-0000-0000-000000000000",
        TENANT_ID
      );
      expect(result).toBe(0);
    });

    it("does not bleed overrides across tenants", async () => {
      // Create a second tenant and set an override there
      const [otherTenant] = await db
        .insert(tenants)
        .values({
          name: "Other Tenant",
          slug: `other-tenant-lk-override-${Date.now()}`,
          bundesland: "NRW",
        })
        .returning();

      try {
        await db.insert(tenantLeistungskomplexOverrides).values({
          tenantId: otherTenant!.id,
          lkId: LK_ID,
          customTimeMinutes: 999,
        });

        // TENANT_ID has no override — must still return base catalog time
        const result = await service.getEffectiveTimeMinutes(LK_ID, TENANT_ID);
        expect(result).toBe(LK_BASE_TIME);
      } finally {
        await db
          .delete(tenantLeistungskomplexOverrides)
          .where(eq(tenantLeistungskomplexOverrides.tenantId, otherTenant!.id));
        await db.delete(tenants).where(eq(tenants.id, otherTenant!.id));
      }
    });
  });
});
