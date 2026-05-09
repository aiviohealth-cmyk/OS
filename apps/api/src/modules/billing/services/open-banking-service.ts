// @ts-nocheck
import { db } from "@aivio/db";
import {
  bankAccounts,
  bankTransactions,
  payments,
  type BankAccount,
  type NewBankAccount,
  type NewBankTransaction,
  type NewPayment,
  eq,
  and,
} from "@aivio/db";
import crypto from "node:crypto";

// ─── Provider Interface ───────────────────────────────────────────────────────

export interface ConnectionUrl {
  url: string;
  state: string; // OAuth state parameter for CSRF protection
}

export interface ProviderBankAccount {
  externalAccountId: string;
  iban: string;
  bic?: string;
  accountName: string;
  accessTokenEncrypted: string;
}

export interface ProviderTransaction {
  externalTransactionId: string;
  valueDate: string; // ISO date YYYY-MM-DD
  bookingDate: string; // ISO date YYYY-MM-DD
  amountCents: number; // positive = incoming, negative = outgoing
  purpose?: string;
  counterpartyName?: string;
  counterpartyIban?: string;
}

export interface IOpenBankingProvider {
  providerName: string;

  /** Start OAuth/link flow — returns redirect URL */
  initiateConnection(tenantId: string): Promise<ConnectionUrl>;

  /** Handle OAuth callback — persists account, returns stored BankAccount */
  handleCallback(
    tenantId: string,
    code: string,
    state: string,
  ): Promise<ProviderBankAccount>;

  /** Fetch recent transactions from provider */
  syncTransactions(
    bankAccountId: string,
    accessTokenEncrypted: string,
  ): Promise<ProviderTransaction[]>;

  /** Handle real-time webhook from provider */
  handleWebhook(payload: unknown): Promise<void>;
}

// ─── Mock Adapter (placeholder until GRAAAAAA-762 provider decision) ──────────

export class MockOpenBankingProvider implements IOpenBankingProvider {
  providerName = "mock";

  async initiateConnection(tenantId: string): Promise<ConnectionUrl> {
    const state = crypto.randomBytes(16).toString("hex");
    return {
      url: `https://mock-bank.example.com/oauth?tenant=${tenantId}&state=${state}`,
      state,
    };
  }

  async handleCallback(
    _tenantId: string,
    _code: string,
    _state: string,
  ): Promise<ProviderBankAccount> {
    return {
      externalAccountId: `mock-${crypto.randomBytes(8).toString("hex")}`,
      iban: "DE89370400440532013000",
      bic: "COBADEFFXXX",
      accountName: "Mock Geschäftskonto",
      accessTokenEncrypted: "mock-token-encrypted",
    };
  }

  async syncTransactions(
    _bankAccountId: string,
    _accessTokenEncrypted: string,
  ): Promise<ProviderTransaction[]> {
    return [];
  }

  async handleWebhook(_payload: unknown): Promise<void> {
    // no-op for mock
  }
}

// ─── Open Banking Service ─────────────────────────────────────────────────────

export class OpenBankingService {
  constructor(
    private provider: IOpenBankingProvider = new MockOpenBankingProvider(),
  ) {}

  async initiateConnection(tenantId: string): Promise<ConnectionUrl> {
    return this.provider.initiateConnection(tenantId);
  }

  async handleCallback(
    tenantId: string,
    code: string,
    state: string,
  ): Promise<BankAccount> {
    const providerAccount = await this.provider.handleCallback(
      tenantId,
      code,
      state,
    );

    let [account] = await db
      .insert(bankAccounts)
      .values({
        id: crypto.randomUUID(),
        tenantId,
        providerName: this.provider.providerName,
        externalAccountId: providerAccount.externalAccountId,
        iban: providerAccount.iban,
        bic: providerAccount.bic,
        accountName: providerAccount.accountName,
        accessTokenEncrypted: providerAccount.accessTokenEncrypted,
        status: "active",
      } satisfies NewBankAccount)
      .onConflictDoNothing()
      .returning();

    if (!account) {
      [account] = await db
        .select()
        .from(bankAccounts)
        .where(
          and(
            eq(bankAccounts.tenantId, tenantId),
            eq(
              bankAccounts.externalAccountId,
              providerAccount.externalAccountId,
            ),
          ),
        );
    }

    return account;
  }

  async listAccounts(tenantId: string): Promise<BankAccount[]> {
    return db
      .select()
      .from(bankAccounts)
      .where(
        and(
          eq(bankAccounts.tenantId, tenantId),
          eq(bankAccounts.status, "active"),
        ),
      );
  }

  async syncTransactions(
    tenantId: string,
    bankAccountId: string,
  ): Promise<number> {
    const [account] = await db
      .select()
      .from(bankAccounts)
      .where(
        and(
          eq(bankAccounts.id, bankAccountId),
          eq(bankAccounts.tenantId, tenantId),
        ),
      );

    if (!account) throw new Error(`Bank account ${bankAccountId} not found`);

    const providerTxns = await this.provider.syncTransactions(
      bankAccountId,
      account.accessTokenEncrypted,
    );

    let imported = 0;
    for (const txn of providerTxns) {
      const newTxn: NewBankTransaction = {
        id: crypto.randomUUID(),
        tenantId,
        bankAccountId,
        externalTransactionId: txn.externalTransactionId,
        valueDate: txn.valueDate,
        bookingDate: txn.bookingDate,
        amountCents: txn.amountCents,
        purpose: txn.purpose,
        counterpartyName: txn.counterpartyName,
        counterpartyIban: txn.counterpartyIban,
      };

      const [inserted] = await db
        .insert(bankTransactions)
        .values(newTxn)
        .onConflictDoNothing()
        .returning();

      if (inserted) {
        // Create a Payment record for incoming transactions
        if (txn.amountCents > 0) {
          const newPayment: NewPayment = {
            id: crypto.randomUUID(),
            tenantId,
            source: "open_banking",
            bankTransactionId: inserted.id,
            amountCents: txn.amountCents,
            paymentDate: txn.valueDate,
            senderName: txn.counterpartyName,
            senderIban: txn.counterpartyIban,
            purpose: txn.purpose,
            matchStatus: "unmatched",
          };
          await db.insert(payments).values(newPayment).onConflictDoNothing();
        }
        imported++;
      }
    }

    await db
      .update(bankAccounts)
      .set({ lastSyncAt: new Date() })
      .where(eq(bankAccounts.id, bankAccountId));

    return imported;
  }

  async handleWebhook(payload: unknown): Promise<void> {
    return this.provider.handleWebhook(payload);
  }
}

export const openBankingService = new OpenBankingService();
