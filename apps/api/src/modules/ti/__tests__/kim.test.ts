import {
  asTenantId,
  createTenantDb,
  db,
  eq,
  tenants,
  tiEinrichtungen,
  tiKimNachrichten,
} from "@orai/db";
import type { TenantId } from "@orai/db";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { StubTiGatewayAdapter, TiGatewayNotConfiguredError } from "../gateway/stub.adapter.js";
import type {
  KimInboxMessage,
  KimSendResult,
  TiGatewayAdapter,
} from "../gateway/ti-gateway.interface.js";
import { KimService } from "../services/kim.service.js";
import { TiEinrichtungService } from "../services/ti-einrichtung.service.js";

let TENANT_ID: TenantId;
let tenantDb: Awaited<ReturnType<typeof createTenantDb>>;

describe("KimService", () => {
  beforeAll(async () => {
    const runId = crypto.randomUUID().slice(0, 8);
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "KIM Test Pflegedienst",
        slug: `kim-test-ci-${runId}`,
        bundesland: "NRW",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);
    tenantDb = await createTenantDb(TENANT_ID);

    // Set up TI record with a KIM address
    const tiSvc = new TiEinrichtungService();
    await tiSvc.upsertStatus(tenantDb, TENANT_ID, {
      kimAdresse: "test-einrichtung@kim.test.de",
      onboardingStatus: "ti_aktiv",
    });
  });

  afterAll(async () => {
    if (TENANT_ID) {
      await db.delete(tiKimNachrichten).where(eq(tiKimNachrichten.tenantId, TENANT_ID));
      await db.delete(tiEinrichtungen).where(eq(tiEinrichtungen.tenantId, TENANT_ID));
      await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
    }
  });

  describe("StubTiGatewayAdapter", () => {
    const stub = new StubTiGatewayAdapter();

    it("kimSend throws TiGatewayNotConfiguredError", async () => {
      await expect(
        stub.kimSend({
          absenderKim: "a@kim.test.de",
          empfaengerKim: "b@kim.test.de",
          betreff: "Test",
          nachrichtBody: "Inhalt",
        })
      ).rejects.toThrow(TiGatewayNotConfiguredError);
    });

    it("kimFetchInbox throws TiGatewayNotConfiguredError", async () => {
      await expect(stub.kimFetchInbox("a@kim.test.de")).rejects.toThrow(
        TiGatewayNotConfiguredError
      );
    });

    it("vzdLookup returns null (safe stub for dev)", async () => {
      const result = await stub.vzdLookup("123456789");
      expect(result).toBeNull();
    });
  });

  describe("sendNachricht with stub gateway", () => {
    it("stores a failed outbound message and rethrows TiGatewayNotConfiguredError", async () => {
      const svc = new KimService(new StubTiGatewayAdapter());
      await expect(
        svc.sendNachricht(tenantDb, TENANT_ID, {
          empfaengerKim: "empfaenger@kim.test.de",
          betreff: "Testnachricht",
          nachrichtBody: "Hello KIM",
        })
      ).rejects.toThrow(TiGatewayNotConfiguredError);

      // The failed outbound record must be persisted for audit
      const failed = await db.query.tiKimNachrichten.findFirst({
        where: eq(tiKimNachrichten.tenantId, TENANT_ID),
      });
      expect(failed).toBeDefined();
      expect(failed!.status).toBe("failed");
      expect(failed!.gatewayFehlerCode).toBe("TI_GATEWAY_NOT_CONFIGURED");
    });
  });

  describe("sendNachricht with mock gateway (success path)", () => {
    it("stores a sent outbound message on gateway success", async () => {
      const mockGateway: TiGatewayAdapter = {
        kimSend: vi.fn().mockResolvedValue({ gatewayMessageId: "gw-123" } as KimSendResult),
        kimFetchInbox: vi.fn().mockResolvedValue([] as KimInboxMessage[]),
        vzdLookup: vi.fn().mockResolvedValue(null),
      };
      const svc = new KimService(mockGateway);

      const result = await svc.sendNachricht(tenantDb, TENANT_ID, {
        empfaengerKim: "empfaenger@kim.test.de",
        betreff: "Genehmigter Test",
        nachrichtBody: "KIM läuft!",
      });

      expect(result.gatewayMessageId).toBe("gw-123");
      expect(result.nachricht.status).toBe("sent");
    });
  });

  describe("getInbox", () => {
    it("returns inbound messages from local store", async () => {
      const svc = new KimService(new StubTiGatewayAdapter());
      const inbox = await svc.getInbox(tenantDb, TENANT_ID);
      expect(Array.isArray(inbox)).toBe(true);
    });
  });

  describe("getSent", () => {
    it("returns outbound messages from local store", async () => {
      const svc = new KimService(new StubTiGatewayAdapter());
      const sent = await svc.getSent(tenantDb, TENANT_ID);
      expect(Array.isArray(sent)).toBe(true);
      for (const m of sent) expect(m.richtung).toBe("outbound");
    });
  });
});
