import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import {
  db,
  asTenantId,
  tenants,
  bankAccounts,
  bankTransactions,
  payments,
  eq,
  type TenantId,
} from "@aivio/db";
import {
  OpenBankingService,
  type IOpenBankingProvider,
  type ProviderBankAccount,
  type ProviderTransaction,
} from "../services/open-banking-service.js";
import crypto from "node:crypto";

let TENANT_ID: TenantId;

const TEST_IBAN = "DE89370400440532013001";

function makeProvider(txns: ProviderTransaction[] = []): IOpenBankingProvider {
  return {
    providerName: "test",
    initiateConnection: async (tenantId) => ({
      url: `https://test.example.com?tenant=${tenantId}`,
      state: "test-state",
    }),
    handleCallback: async (): Promise<ProviderBankAccount> => ({
      externalAccountId: `ext-${crypto.randomBytes(4).toString("hex")}`,
      iban: TEST_IBAN,
      bic: "TESTDEXX",
      accountName: "Test Konto",
      accessTokenEncrypted: "enc-token",
    }),
    syncTransactions: async () => txns,
    handleWebhook: async () => {},
  };
}

describe("OpenBankingService", () => {
  let service: OpenBankingService;

  beforeAll(async () => {
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test OpenBanking Tenant",
        slug: "test-openbanking-ci",
        bundesland: "NRW",
        ikNummer: "987654321",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);

    service = new OpenBankingService(makeProvider());
  });

  afterAll(async () => {
    await db.delete(payments).where(eq(payments.tenantId, TENANT_ID));
    await db
      .delete(bankTransactions)
      .where(eq(bankTransactions.tenantId, TENANT_ID));
    await db.delete(bankAccounts).where(eq(bankAccounts.tenantId, TENANT_ID));
    await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
  });

  it("initiateConnection returns a URL and state", async () => {
    const result = await service.initiateConnection(TENANT_ID);
    expect(result.url).toContain(TENANT_ID);
    expect(result.state).toBe("test-state");
  });

  it("handleCallback persists bank account and returns it", async () => {
    const account = await service.handleCallback(
      TENANT_ID,
      "code-123",
      "state-abc",
    );
    expect(account).toBeDefined();
    expect(account.iban).toBe(TEST_IBAN);
    expect(account.tenantId).toBe(TENANT_ID);
    expect((account as any).accessTokenEncrypted).toBe("enc-token");

    const stored = await service.listAccounts(TENANT_ID);
    expect(stored.some((a) => a.iban === TEST_IBAN)).toBe(true);
  });

  it("syncTransactions imports transactions and creates Payment records for income", async () => {
    const account = (await service.listAccounts(TENANT_ID))[0]!;

    const txns: ProviderTransaction[] = [
      {
        externalTransactionId: `txn-${Date.now()}`,
        valueDate: "2026-05-01",
        bookingDate: "2026-05-01",
        amountCents: 50000, // incoming
        purpose: "Test Zahlung",
        counterpartyName: "AOK Nordwest",
        counterpartyIban: "DE00000000000000000001",
      },
      {
        externalTransactionId: `txn-out-${Date.now()}`,
        valueDate: "2026-05-02",
        bookingDate: "2026-05-02",
        amountCents: -1500, // outgoing — should NOT create Payment
        purpose: "Bankgebühr",
      },
    ];

    const svcWithTxns = new OpenBankingService(makeProvider(txns));
    const imported = await svcWithTxns.syncTransactions(TENANT_ID, account.id);
    expect(imported).toBe(2); // both transactions are imported

    // But only the incoming one creates a payment
    const pmts = await db
      .select()
      .from(payments)
      .where(eq(payments.tenantId, TENANT_ID));
    expect(pmts.length).toBe(1);
    expect(pmts[0]!.amountCents).toBe(50000);
    expect(pmts[0]!.source).toBe("open_banking");
    expect(pmts[0]!.matchStatus).toBe("unmatched");
  });

  it("syncTransactions is idempotent — duplicate externalTransactionId is skipped", async () => {
    const account = (await service.listAccounts(TENANT_ID))[0]!;

    const txns = await db
      .select()
      .from(bankTransactions)
      .where(eq(bankTransactions.tenantId, TENANT_ID));
    expect(txns.length).toBeGreaterThan(0);

    const duplicateTxns: ProviderTransaction[] = txns.map((t) => ({
      externalTransactionId: t.externalTransactionId,
      valueDate: t.valueDate,
      bookingDate: t.bookingDate,
      amountCents: t.amountCents,
      purpose: t.purpose ?? undefined,
    }));

    const svcWithDups = new OpenBankingService(makeProvider(duplicateTxns));
    const imported = await svcWithDups.syncTransactions(TENANT_ID, account.id);
    expect(imported).toBe(0); // all duplicates — none imported
  });
});
