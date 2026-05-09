import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  db,
  createTenantDb,
  asTenantId,
  tenants,
  tiEinrichtungen,
  tiSmcbAntraege,
  eq,
} from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { TiEinrichtungService } from "../services/ti-einrichtung.service.js";

let TENANT_ID: TenantId;
let tenantDb: Awaited<ReturnType<typeof createTenantDb>>;

const svc = new TiEinrichtungService();

describe("TiEinrichtungService", () => {
  beforeAll(async () => {
    const runId = crypto.randomUUID().slice(0, 8);
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "TI Test Pflegedienst",
        slug: `ti-test-ci-${runId}`,
        bundesland: "NRW",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);
    tenantDb = await createTenantDb(TENANT_ID);
  });

  afterAll(async () => {
    if (TENANT_ID) {
      await db
        .delete(tiSmcbAntraege)
        .where(eq(tiSmcbAntraege.tenantId, TENANT_ID));
      await db
        .delete(tiEinrichtungen)
        .where(eq(tiEinrichtungen.tenantId, TENANT_ID));
      await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
    }
  });

  describe("getStatus", () => {
    it("returns null when no TI record exists yet", async () => {
      const result = await svc.getStatus(tenantDb, TENANT_ID);
      expect(result).toBeNull();
    });
  });

  describe("upsertStatus", () => {
    it("creates a new TI record on first upsert", async () => {
      const result = await svc.upsertStatus(tenantDb, TENANT_ID, {
        onboardingStatus: "not_started",
      });
      expect(result).toBeDefined();
      expect(result.tenantId).toBe(TENANT_ID);
      expect(result.onboardingStatus).toBe("not_started");
    });

    it("updates existing record on subsequent upsert", async () => {
      const result = await svc.upsertStatus(tenantDb, TENANT_ID, {
        smcbIkNummer: "123456789",
        onboardingStatus: "smcb_beantragt",
      });
      expect(result.smcbIkNummer).toBe("123456789");
      expect(result.onboardingStatus).toBe("smcb_beantragt");
    });

    it("sets kimAdresseAktiviertAm when kimAdresse is provided", async () => {
      const result = await svc.upsertStatus(tenantDb, TENANT_ID, {
        kimAdresse: "einrichtung@kim.test.de",
        onboardingStatus: "smcb_erteilt",
      });
      expect(result.kimAdresse).toBe("einrichtung@kim.test.de");
      expect(result.kimAdresseAktiviertAm).toBeDefined();
    });

    it("sets vzdRegistriertAm when vzdRegistriert becomes true", async () => {
      const result = await svc.upsertStatus(tenantDb, TENANT_ID, {
        vzdRegistriert: true,
        onboardingStatus: "ti_aktiv",
      });
      expect(result.vzdRegistriert).toBe(true);
      expect(result.vzdRegistriertAm).toBeDefined();
      expect(result.onboardingStatus).toBe("ti_aktiv");
    });
  });

  describe("SMC-B Anträge", () => {
    let antragId: string;

    it("creates an SMC-B Antrag and advances onboarding status", async () => {
      // Reset status to not_started so the advancement check triggers
      await svc.upsertStatus(tenantDb, TENANT_ID, {
        onboardingStatus: "not_started",
      });

      const antrag = await svc.createAntrag(tenantDb, TENANT_ID, {
        anbieter: "d_trust",
        einrichtungsname: "Pflegedienst Test GmbH",
        ikNummer: "987654321",
        ansprechpartnerEmail: "test@pflegedienst.de",
      });

      expect(antrag).toBeDefined();
      expect(antrag.anbieter).toBe("d_trust");
      expect(antrag.status).toBe("entwurf");
      expect(antrag.ikNummer).toBe("987654321");
      antragId = antrag.id;

      // TI onboarding should have been auto-advanced
      const tiStatus = await svc.getStatus(tenantDb, TENANT_ID);
      expect(tiStatus?.onboardingStatus).toBe("smcb_beantragt");
    });

    it("lists Anträge for the tenant", async () => {
      const list = await svc.listAntraege(tenantDb, TENANT_ID);
      expect(list.length).toBeGreaterThanOrEqual(1);
      expect(list.some((a) => a.id === antragId)).toBe(true);
    });

    it("updates Antrag status to eingereicht", async () => {
      const updated = await svc.updateAntrag(tenantDb, TENANT_ID, antragId, {
        status: "eingereicht",
        referenzNummer: "DTR-2026-0042",
        eingereichtAm: new Date().toISOString(),
      });
      expect(updated).toBeDefined();
      expect(updated!.status).toBe("eingereicht");
      expect(updated!.referenzNummer).toBe("DTR-2026-0042");
    });

    it("returns null for unknown antragId", async () => {
      const result = await svc.updateAntrag(
        tenantDb,
        TENANT_ID,
        "non-existent",
        {
          status: "storniert",
        },
      );
      expect(result).toBeNull();
    });
  });
});
