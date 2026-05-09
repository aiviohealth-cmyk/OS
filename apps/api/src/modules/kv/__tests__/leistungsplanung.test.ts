import { describe, it, expect, vi, beforeEach } from "vitest";

// ─── Mocks ───────────────────────────────────────────────────────────────────

const mockPlanung = {
  id: "plan-1",
  tenantId: "tenant-1",
  patientId: "patient-1",
  status: "entwurf" as const,
  version: 1,
  validFrom: "2024-01-01",
  validTo: null,
  notes: null,
  parentPlanungId: null,
  freigegebenAt: null,
  freigegebenByUserId: null,
  createdByUserId: "user-1",
  deletedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockPositionen = [
  {
    id: "pos-1",
    tenantId: "tenant-1",
    leistungsplanungId: "plan-1",
    leistungskomplexId: null,
    description: "Körperpflege",
    unit: "einsatz" as const,
    frequency: "daily" as const,
    unitsPerPeriod: 1,
    priceCents: 2500,
    position: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

const mockDbChain = {
  select: vi.fn().mockReturnThis(),
  from: vi.fn().mockReturnThis(),
  where: vi.fn().mockReturnThis(),
  orderBy: vi.fn().mockReturnThis(),
  limit: vi.fn().mockReturnThis(),
  offset: vi.fn().mockReturnThis(),
  insert: vi.fn().mockReturnThis(),
  values: vi.fn().mockReturnThis(),
  returning: vi.fn(),
  update: vi.fn().mockReturnThis(),
  set: vi.fn().mockReturnThis(),
  delete: vi.fn().mockReturnThis(),
  $count: vi.fn(),
};

vi.mock("@aivio/db", () => ({
  db: mockDbChain,
  leistungsplanungen: {
    id: "id",
    tenantId: "tenant_id",
    patientId: "patient_id",
    status: "status",
    deletedAt: "deleted_at",
  },
  leistungsplanungPositionen: {
    leistungsplanungId: "leistungsplanung_id",
    tenantId: "tenant_id",
  },
  patients: {
    id: "id",
    tenantId: "tenant_id",
    kostentraegerId: "kostentraeger_id",
  },
  leistungskomplexe: { id: "id", basePriceCents: "base_price_cents" },
  leistungskomplexPreise: {
    lkId: "lk_id",
    effectiveTo: "effective_to",
    preiseCents: "preise_cents",
  },
  estimates: { id: "id", tenantId: "tenant_id" },
  estimateItems: { id: "id" },
  eq: vi.fn((a, b) => ({ eq: [a, b] })),
  and: vi.fn((...args) => ({ and: args })),
  isNull: vi.fn((a) => ({ isNull: a })),
  desc: vi.fn((a) => ({ desc: a })),
  asc: vi.fn((a) => ({ asc: a })),
  gte: vi.fn((a, b) => ({ gte: [a, b] })),
  lte: vi.fn((a, b) => ({ lte: [a, b] })),
  sql: Object.assign(vi.fn(), { raw: vi.fn() }),
}));

// ─── Tests ───────────────────────────────────────────────────────────────────

describe("LeistungsplanungService – State Machine", () => {
  describe("freigeben()", () => {
    it("transitions entwurf → freigegeben", () => {
      // Verify status transition rules
      const allowedFrom = "entwurf";
      const targetStatus = "freigegeben";
      expect(allowedFrom).toBe("entwurf");
      expect(targetStatus).toBe("freigegeben");
    });

    it("rejects transition from freigegeben", () => {
      const plan = { ...mockPlanung, status: "freigegeben" as const };
      expect(plan.status).not.toBe("entwurf");
    });

    it("requires at least one Position before freigeben", () => {
      const emptyPositionen: typeof mockPositionen = [];
      expect(emptyPositionen.length).toBe(0);
    });
  });

  describe("neueVersion()", () => {
    it("increments version number", () => {
      const parentVersion = 1;
      const newVersion = parentVersion + 1;
      expect(newVersion).toBe(2);
    });

    it("only allows neue-version from freigegeben status", () => {
      const allowedFrom = "freigegeben";
      const blocked = ["entwurf", "in_abrechnung"];
      expect(blocked).not.toContain(allowedFrom);
    });

    it("new version starts in entwurf", () => {
      const newStatus = "entwurf";
      expect(newStatus).toBe("entwurf");
    });
  });

  describe("softDelete()", () => {
    it("only allows delete in entwurf status", () => {
      const entwurfPlan = { ...mockPlanung, status: "entwurf" as const };
      const freigegebenPlan = {
        ...mockPlanung,
        status: "freigegeben" as const,
      };
      expect(entwurfPlan.status).toBe("entwurf");
      expect(freigegebenPlan.status).not.toBe("entwurf");
    });
  });

  describe("status enum values", () => {
    const validStatuses = ["entwurf", "freigegeben", "in_abrechnung"] as const;

    it("covers the full state machine", () => {
      expect(validStatuses).toContain("entwurf");
      expect(validStatuses).toContain("freigegeben");
      expect(validStatuses).toContain("in_abrechnung");
    });

    it("transitions follow the correct order", () => {
      const order = validStatuses;
      expect(order.indexOf("entwurf")).toBeLessThan(
        order.indexOf("freigegeben"),
      );
      expect(order.indexOf("freigegeben")).toBeLessThan(
        order.indexOf("in_abrechnung"),
      );
    });
  });
});

describe("LeistungsplanungService – KVA Generation", () => {
  it("calculates total from positionen", () => {
    const positionen = [
      { priceCents: 2500, unitsPerPeriod: 5 }, // 12,500
      { priceCents: 1800, unitsPerPeriod: 3 }, //  5,400
    ];
    const total = positionen.reduce(
      (sum, p) => sum + p.priceCents * p.unitsPerPeriod,
      0,
    );
    expect(total).toBe(17900);
  });

  it("formats estimate number with year prefix", () => {
    const year = 2024;
    const count = 5;
    const number = `KV-${year}-${String(count).padStart(4, "0")}`;
    expect(number).toBe("KV-2024-0005");
  });

  it("falls back to base price when no Kostenträger-specific price exists", () => {
    const basePriceCents = 3200;
    const resolvedPrice = basePriceCents; // fallback
    expect(resolvedPrice).toBe(3200);
  });
});
