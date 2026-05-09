import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// ─── DB mock ──────────────────────────────────────────────────────────────────
// Needs to support fluent chains: db.insert().values().returning()

function makeMockDb() {
  const self: any = {};
  self.select = vi.fn().mockReturnValue(self);
  self.from = vi.fn().mockReturnValue(self);
  self.where = vi.fn().mockReturnValue(self);
  self.limit = vi.fn().mockResolvedValue([]);
  self.insert = vi.fn().mockReturnValue(self);
  self.values = vi.fn().mockReturnValue(self);
  self.returning = vi.fn().mockResolvedValue([{ id: "user-created-id" }]);
  self.update = vi.fn().mockReturnValue(self);
  self.set = vi.fn().mockReturnValue(self);
  return self;
}

const mockDb = makeMockDb();

vi.mock("@aivio/db", () => ({
  db: mockDb,
  createReleasableTenantDb: vi
    .fn()
    .mockReturnValue({ db: mockDb, release: vi.fn() }),
  onboardingSessions: {},
  sepaMandates: {},
  stripeWebhookEvents: {},
  tenants: {},
  users: { id: "id" },
  eq: vi.fn(),
  asTenantId: (id: string) => id,
}));

const mockStripeInstance = {
  customers: {
    create: vi.fn().mockResolvedValue({ id: "cus_test123" }),
  },
  setupIntents: {
    create: vi.fn().mockResolvedValue({
      id: "seti_test123",
      client_secret: "seti_test123_secret",
      status: "requires_action",
    }),
    retrieve: vi.fn().mockResolvedValue({
      id: "seti_test123",
      status: "succeeded",
      payment_method: {
        id: "pm_test",
        sepa_debit: { last4: "3000" },
        billing_details: { name: "Hans Muster" },
      },
      mandate: "mandate_test",
    }),
  },
  mandates: {
    retrieve: vi.fn().mockResolvedValue({ id: "mandate_test" }),
  },
  paymentMethods: {
    detach: vi.fn().mockResolvedValue({}),
  },
};

vi.mock("stripe", () => {
  const ctor = vi.fn().mockImplementation(() => mockStripeInstance);
  return { default: ctor };
});

vi.mock("../../../lib/mailer.js", () => ({
  sendProductionReadyEmail: vi.fn().mockResolvedValue(undefined),
}));

// ─── createSepaSetupIntent ─────────────────────────────────────────────────────

describe("createSepaSetupIntent", () => {
  let mockSession: any;

  beforeEach(() => {
    process.env["STRIPE_SECRET_KEY"] = "sk_test_fake";
    mockSession = {
      id: "session-1",
      tokenJti: "jti-1",
      name: "Pflegedienst Muster",
      address: "Musterstr. 1",
      email: "test@example.com",
      status: "demo_provisioned",
      expiresAt: new Date(Date.now() + 86400000),
    };
    vi.clearAllMocks();
    // Restore fluent chain after clearAllMocks
    mockDb.select.mockReturnValue(mockDb);
    mockDb.from.mockReturnValue(mockDb);
    mockDb.where.mockReturnValue(mockDb);
    mockDb.insert.mockReturnValue(mockDb);
    mockDb.values.mockReturnValue(mockDb);
    mockDb.returning.mockResolvedValue([{ id: "user-created-id" }]);
    mockDb.update.mockReturnValue(mockDb);
    mockDb.set.mockReturnValue(mockDb);
  });

  afterEach(() => {
    process.env["STRIPE_SECRET_KEY"] = undefined;
  });

  it("creates SetupIntent and returns clientSecret + setupIntentId", async () => {
    mockDb.limit.mockResolvedValueOnce([mockSession]);

    const { createSepaSetupIntent } =
      await import("../services/sepa.service.js");
    const result = await createSepaSetupIntent("session-1");

    expect(result.clientSecret).toBe("seti_test123_secret");
    expect(result.setupIntentId).toBe("seti_test123");
  });

  it("throws if session not found", async () => {
    mockDb.limit.mockResolvedValueOnce([]);

    const { createSepaSetupIntent } =
      await import("../services/sepa.service.js");
    await expect(createSepaSetupIntent("missing")).rejects.toThrow(
      "Session not found",
    );
  });

  it("throws if session expired", async () => {
    mockDb.limit.mockResolvedValueOnce([
      { ...mockSession, expiresAt: new Date(Date.now() - 1000) },
    ]);

    const { createSepaSetupIntent } =
      await import("../services/sepa.service.js");
    await expect(createSepaSetupIntent("session-1")).rejects.toThrow(
      "Session expired",
    );
  });

  it("throws if session already in sepa_pending", async () => {
    mockDb.limit.mockResolvedValueOnce([
      { ...mockSession, status: "sepa_pending" },
    ]);

    const { createSepaSetupIntent } =
      await import("../services/sepa.service.js");
    await expect(createSepaSetupIntent("session-1")).rejects.toThrow(
      "already initiated",
    );
  });

  it("throws if already provisioned", async () => {
    mockDb.limit.mockResolvedValueOnce([
      { ...mockSession, status: "production_provisioned" },
    ]);

    const { createSepaSetupIntent } =
      await import("../services/sepa.service.js");
    await expect(createSepaSetupIntent("session-1")).rejects.toThrow(
      "Already provisioned",
    );
  });

  it("accepts pending status (user skips demo)", async () => {
    mockDb.limit.mockResolvedValueOnce([{ ...mockSession, status: "pending" }]);

    const { createSepaSetupIntent } =
      await import("../services/sepa.service.js");
    const result = await createSepaSetupIntent("session-1");
    expect(result.clientSecret).toBeDefined();
  });
});

// ─── confirmSepaMandate ────────────────────────────────────────────────────────

describe("confirmSepaMandate", () => {
  beforeEach(() => {
    process.env["STRIPE_SECRET_KEY"] = "sk_test_fake";
    vi.clearAllMocks();
    mockDb.update.mockReturnValue(mockDb);
    mockDb.set.mockReturnValue(mockDb);
    mockDb.where.mockReturnValue(mockDb);
  });

  afterEach(() => {
    process.env["STRIPE_SECRET_KEY"] = undefined;
  });

  it("returns mandate details on success", async () => {
    const { confirmSepaMandate } = await import("../services/sepa.service.js");
    const result = await confirmSepaMandate("seti_test123");

    expect(result.setupIntentId).toBe("seti_test123");
    expect(result.ibanLast4).toBe("3000");
    expect(result.accountHolderName).toBe("Hans Muster");
  });

  it("throws if SetupIntent not succeeded", async () => {
    mockStripeInstance.setupIntents.retrieve.mockResolvedValueOnce({
      id: "seti_failed",
      status: "requires_payment_method",
      payment_method: null,
      mandate: null,
    });

    const { confirmSepaMandate } = await import("../services/sepa.service.js");
    await expect(confirmSepaMandate("seti_failed")).rejects.toThrow(
      "SetupIntent not succeeded",
    );
  });
});

// ─── cancelSepaMandate ─────────────────────────────────────────────────────────

describe("cancelSepaMandate", () => {
  beforeEach(() => {
    process.env["STRIPE_SECRET_KEY"] = "sk_test_fake";
    vi.clearAllMocks();
    mockDb.select.mockReturnValue(mockDb);
    mockDb.from.mockReturnValue(mockDb);
    mockDb.where.mockReturnValue(mockDb);
    mockDb.update.mockReturnValue(mockDb);
    mockDb.set.mockReturnValue(mockDb);
  });

  afterEach(() => {
    process.env["STRIPE_SECRET_KEY"] = undefined;
  });

  it("does nothing if mandate already cancelled", async () => {
    mockDb.limit.mockResolvedValueOnce([
      {
        id: "m-1",
        stripeSetupIntentId: "seti_test",
        stripeMandateId: "mandate_test",
        stripePaymentMethodId: "pm_test",
        status: "cancelled",
      },
    ]);

    const { cancelSepaMandate } = await import("../services/sepa.service.js");
    await cancelSepaMandate("seti_test", "test");
    expect(mockDb.update).not.toHaveBeenCalled();
  });

  it("cancels a confirmed mandate", async () => {
    mockDb.limit.mockResolvedValueOnce([
      {
        id: "m-1",
        stripeSetupIntentId: "seti_test",
        stripeMandateId: "mandate_test",
        stripePaymentMethodId: "pm_test",
        status: "confirmed",
      },
    ]);

    const { cancelSepaMandate } = await import("../services/sepa.service.js");
    await cancelSepaMandate("seti_test", "provisioning_failed");
    expect(mockDb.update).toHaveBeenCalled();
  });

  it("does nothing if no mandate record found", async () => {
    mockDb.limit.mockResolvedValueOnce([]);

    const { cancelSepaMandate } = await import("../services/sepa.service.js");
    await cancelSepaMandate("seti_missing", "test");
    expect(mockDb.update).not.toHaveBeenCalled();
  });
});

// ─── production-provision.service ─────────────────────────────────────────────

describe("provisionProductionTenant", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env["APP_URL"] = "http://localhost:3000";
    process.env["STRIPE_SECRET_KEY"] = "sk_test_fake";
    // Restore fluent chain after clearAllMocks
    mockDb.select.mockReturnValue(mockDb);
    mockDb.from.mockReturnValue(mockDb);
    mockDb.where.mockReturnValue(mockDb);
    mockDb.insert.mockReturnValue(mockDb);
    mockDb.values.mockReturnValue(mockDb);
    mockDb.returning.mockResolvedValue([{ id: "user-created-id" }]);
    mockDb.update.mockReturnValue(mockDb);
    mockDb.set.mockReturnValue(mockDb);
  });

  afterEach(() => {
    process.env["APP_URL"] = undefined;
    process.env["STRIPE_SECRET_KEY"] = undefined;
  });

  it("throws if session not found", async () => {
    mockDb.limit.mockResolvedValueOnce([]);

    const { provisionProductionTenant } =
      await import("../services/production-provision.service.js");
    await expect(provisionProductionTenant("missing")).rejects.toThrow(
      "Session not found",
    );
  });

  it("throws if already provisioned", async () => {
    mockDb.limit.mockResolvedValueOnce([
      {
        id: "s-1",
        status: "production_provisioned",
        name: "Pflege GmbH",
        email: "admin@pflege.de",
        expiresAt: new Date(Date.now() + 86400000),
      },
    ]);

    const { provisionProductionTenant } =
      await import("../services/production-provision.service.js");
    await expect(provisionProductionTenant("s-1")).rejects.toThrow(
      "Already provisioned",
    );
  });

  it("provisions a production tenant and returns credentials", async () => {
    mockDb.limit
      .mockResolvedValueOnce([
        {
          id: "s-1",
          status: "sepa_pending",
          name: "Pflege GmbH",
          email: "admin@pflege.de",
          expiresAt: new Date(Date.now() + 86400000),
        },
      ])
      .mockResolvedValueOnce([]); // sepa_mandates lookup

    const { provisionProductionTenant } =
      await import("../services/production-provision.service.js");
    const result = await provisionProductionTenant("s-1");

    expect(result.adminEmail).toBe("admin@pflege.de");
    expect(result.tenantId).toBeTruthy();
    expect(result.userId).toBe("user-created-id");
    expect(result.adminPassword).toMatch(/^Aivio/);
  });
});

// ─── mailer utility ───────────────────────────────────────────────────────────

describe("sendProductionReadyEmail", () => {
  it("calls the mailer (mocked) without throwing", async () => {
    // The mailer is mocked at the module level above — just confirm no throw
    const { sendProductionReadyEmail } = await import("../../../lib/mailer.js");
    await expect(
      sendProductionReadyEmail({
        to: "user@example.com",
        name: "Test GmbH",
        loginUrl: "http://localhost:3000/login",
        adminPassword: "TestPass123!",
      }),
    ).resolves.toBeUndefined();
  });
});
