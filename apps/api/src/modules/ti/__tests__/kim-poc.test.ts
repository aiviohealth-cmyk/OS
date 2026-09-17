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
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MockTiGatewayAdapter } from "../gateway/mock.adapter.js";
import { KimService } from "../services/kim.service.js";
import { TiEinrichtungService } from "../services/ti-einrichtung.service.js";

let TENANT_ID: TenantId;
let tenantDb: Awaited<ReturnType<typeof createTenantDb>>;

describe("KIM-Client PoC: Test-Pflegekasse", () => {
  beforeAll(async () => {
    const runId = crypto.randomUUID().slice(0, 8);
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "KIM PoC Test Tenant",
        slug: `kim-poc-test-${runId}`,
        bundesland: "NRW",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);
    tenantDb = await createTenantDb(TENANT_ID);

    const tiSvc = new TiEinrichtungService();
    await tiSvc.upsertStatus(tenantDb, TENANT_ID, {
      kimAdresse: "apartment-service@kim.test.de",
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

  describe("PoC: Send message to Test-Pflegekasse with MockTiGatewayAdapter", () => {
    it("successfully sends message and stores sent record", async () => {
      const mockGateway = new MockTiGatewayAdapter();
      const svc = new KimService(mockGateway);

      const result = await svc.sendNachricht(tenantDb, TENANT_ID, {
        empfaengerKim: "test-pflegekasse@kim.test.de",
        betreff: "KIM-PoC Testnachricht",
        nachrichtBody: "Testnachricht vom KIM-Client PoC",
      });

      expect(result.gatewayMessageId).toBeDefined();
      expect(result.gatewayMessageId).toMatch(/^mock-gw-/);

      const sent = await db.query.tiKimNachrichten.findFirst({
        where: eq(tiKimNachrichten.tenantId, TENANT_ID),
      });
      expect(sent).toBeDefined();
      expect(sent!.status).toBe("sent");
      expect(sent!.empfaengerKim).toBe("test-pflegekasse@kim.test.de");
      expect(sent!.gatewayMessageId).toBe(result.gatewayMessageId);
      expect(sent!.gesendetAm).toBeDefined();
    });

    it("successfully sends message with attachments", async () => {
      const mockGateway = new MockTiGatewayAdapter();
      const svc = new KimService(mockGateway);

      const testAttachment = {
        dateiname: "test.pdf",
        mimeType: "application/pdf",
        inhaltBase64: Buffer.from("Test attachment content").toString("base64"),
      };

      const result = await svc.sendNachricht(tenantDb, TENANT_ID, {
        empfaengerKim: "test-pflegekasse@kim.test.de",
        betreff: "KIM-PoC mit Anhang",
        nachrichtBody: "Test mit Anhang",
        anhaenge: [testAttachment],
      });

      expect(result.gatewayMessageId).toBeDefined();

      const sent = await db.query.tiKimNachrichten.findFirst({
        where: eq(tiKimNachrichten.tenantId, TENANT_ID),
      });
      expect(sent).toBeDefined();
      expect(sent!.anhaenge).toBeDefined();
    });

    it("mock gateway tracks sent messages", async () => {
      const mockGateway = new MockTiGatewayAdapter();
      const svc = new KimService(mockGateway);

      await svc.sendNachricht(tenantDb, TENANT_ID, {
        empfaengerKim: "test-pflegekasse@kim.test.de",
        betreff: "Message 1",
        nachrichtBody: "First test",
      });

      await svc.sendNachricht(tenantDb, TENANT_ID, {
        empfaengerKim: "test-pflegekasse@kim.test.de",
        betreff: "Message 2",
        nachrichtBody: "Second test",
      });

      const sentMessages = mockGateway.getSentMessages();
      expect(sentMessages.length).toBe(2);
      expect(sentMessages[0].betreff).toBe("Message 1");
      expect(sentMessages[1].betreff).toBe("Message 2");
    });

    it("VZD lookup works for test IK numbers", async () => {
      const mockGateway = new MockTiGatewayAdapter();

      const result = await mockGateway.vzdLookup("123456789");

      expect(result).toBeDefined();
      expect(result!.kimAdresse).toBe("test-123456789@kim.test.de");
      expect(result!.einrichtungsname).toBe("Test-Pflegekasse GmbH");
      expect(result!.smcbAktiv).toBe(true);
    });
  });
});
