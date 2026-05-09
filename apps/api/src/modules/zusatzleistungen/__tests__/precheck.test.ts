import { describe, it, expect, vi } from "vitest";
import { AbrechnungPrecheckService } from "../services/precheck.service.js";
import type { TenantDb } from "../services/precheck.service.js";
import type { AbrechnungPrecheckRequest } from "../schemas/index.js";

const PATIENT_ID = "patient-0000-0000-0000-000000000001";

// Build a mock TenantDb (Drizzle-style) that returns controlled fixture data.
// The service uses db.query.*.findFirst and db.select().from().where().limit()
function makeMockDb(fixtures: {
  patient?: object | null;
  contract?: object | null;
  kt?: object | null;
  lkRows?: object[];
}): TenantDb {
  const {
    patient = { id: PATIENT_ID, pflegeGrad: "pg2", kostentraegerId: "kt-1" },
    contract = {
      id: "contract-1",
      status: "active",
      kostentraegerId: "kt-1",
      patientId: PATIENT_ID,
    },
    kt = { id: "kt-1", active: true },
    lkRows = [{ lkNumber: "LK02", id: "lk-02" }],
  } = fixtures;

  // Fluent builder for db.select().from().where().limit()
  const selectChain = {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    innerJoin: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue(lkRows),
  };

  return {
    query: {
      patients: { findFirst: vi.fn().mockResolvedValue(patient) },
      contracts: { findFirst: vi.fn().mockResolvedValue(contract) },
      kostentraeger: { findFirst: vi.fn().mockResolvedValue(kt) },
    },
    ...selectChain,
  } as unknown as TenantDb;
}

const service = new AbrechnungPrecheckService();

async function runPrecheck(db: TenantDb, req: AbrechnungPrecheckRequest) {
  return service.runPrecheck(db, PATIENT_ID, req);
}

// ── documentation_only codes ────────────────────────────────────────────────

describe("documentation_only codes", () => {
  it("returns OK for STURZ_DOKUMENTATION", async () => {
    const db = makeMockDb({});
    const result = await runPrecheck(db, {
      zusatzleistungen: [
        { code: "STURZ_DOKUMENTATION", description: "Sturzdoku" },
      ],
    });
    expect(result.overallStatus).toBe("OK");
    expect(result.items[0]?.status).toBe("OK");
    expect(result.mdkCompliant).toBe(true);
  });

  it("returns OK for SCHMERZ_DOKUMENTATION", async () => {
    const db = makeMockDb({});
    const result = await runPrecheck(db, {
      zusatzleistungen: [
        { code: "SCHMERZ_DOKUMENTATION", description: "Schmerzdoku" },
      ],
    });
    expect(result.items[0]?.status).toBe("OK");
  });

  it("returns OK for ZEITUEBERZIEHUNG with documentation reason", async () => {
    const db = makeMockDb({});
    const result = await runPrecheck(db, {
      zusatzleistungen: [
        { code: "ZEITUEBERZIEHUNG", description: "Zeitüberschreitung" },
      ],
    });
    expect(result.items[0]?.status).toBe("OK");
    expect(result.items[0]?.reason).toContain("dokumentationspflichtig");
  });
});

// ── SGB XI: ZUSATZ_KOERPERPFLEGE_ERWEITERT ────────────────────────────────

describe("ZUSATZ_KOERPERPFLEGE_ERWEITERT (SGB XI)", () => {
  it("returns OK for PG2 patient with active contract and Kostenträger", async () => {
    const db = makeMockDb({});
    const result = await runPrecheck(db, {
      zusatzleistungen: [
        {
          code: "ZUSATZ_KOERPERPFLEGE_ERWEITERT",
          description: "Dusche statt Teilwäsche",
        },
      ],
    });
    expect(result.items[0]?.status).toBe("OK");
    expect(result.items[0]?.sgbType).toBe("XI");
    expect(result.items[0]?.suggestedLkNumbers).toContain("LK02");
    expect(result.overallStatus).toBe("OK");
    expect(result.mdkCompliant).toBe(true);
  });

  it("returns ABGELEHNT when patient has pg0", async () => {
    const db = makeMockDb({
      patient: { id: PATIENT_ID, pflegeGrad: "pg0", kostentraegerId: "kt-1" },
    });
    const result = await runPrecheck(db, {
      zusatzleistungen: [
        {
          code: "ZUSATZ_KOERPERPFLEGE_ERWEITERT",
          description: "Erweiterte Körperpflege",
        },
      ],
    });
    expect(result.items[0]?.status).toBe("ABGELEHNT");
    expect(result.overallStatus).toBe("ABGELEHNT");
    expect(result.mdkCompliant).toBe(false);
    expect(result.items[0]?.reason).toContain("pg0");
  });

  it("returns WARNUNG when no active contract", async () => {
    const db = makeMockDb({ contract: null });
    const result = await runPrecheck(db, {
      zusatzleistungen: [
        { code: "ZUSATZ_KOERPERPFLEGE_ERWEITERT", description: "Dusche" },
      ],
    });
    expect(result.items[0]?.status).toBe("WARNUNG");
    expect(result.items[0]?.reason).toContain("Pflegevertrag");
  });

  it("returns WARNUNG when Kostenträger is inactive", async () => {
    const db = makeMockDb({ kt: { id: "kt-1", active: false } });
    const result = await runPrecheck(db, {
      zusatzleistungen: [
        { code: "ZUSATZ_KOERPERPFLEGE_ERWEITERT", description: "Dusche" },
      ],
    });
    expect(result.items[0]?.status).toBe("WARNUNG");
    expect(result.items[0]?.reason).toContain("Kostenträger");
  });
});

// ── SGB V: ZUSATZ_WUNDVERSORGUNG ─────────────────────────────────────────────

describe("ZUSATZ_WUNDVERSORGUNG (SGB V)", () => {
  it("always returns WARNUNG — Verordnung required, cannot auto-confirm", async () => {
    const db = makeMockDb({});
    const result = await runPrecheck(db, {
      zusatzleistungen: [
        { code: "ZUSATZ_WUNDVERSORGUNG", description: "Wundversorgung" },
      ],
    });
    expect(result.items[0]?.status).toBe("WARNUNG");
    expect(result.items[0]?.sgbType).toBe("V");
    expect(result.items[0]?.reason).toContain("Verordnung");
    // WARNUNG does not fail MDK compliance
    expect(result.mdkCompliant).toBe(true);
  });
});

// ── Unknown codes ─────────────────────────────────────────────────────────────

describe("unknown codes", () => {
  it("returns WARNUNG and prompts manual review", async () => {
    const db = makeMockDb({});
    const result = await runPrecheck(db, {
      zusatzleistungen: [
        { code: "UNKNOWN_CODE_XYZ", description: "Unbekannte Leistung" },
      ],
    });
    expect(result.items[0]?.status).toBe("WARNUNG");
    expect(result.items[0]?.reason).toContain("manuelle Prüfung");
  });
});

// ── Overall status aggregation ────────────────────────────────────────────────

describe("overall status aggregation", () => {
  it("is ABGELEHNT if any item is ABGELEHNT", async () => {
    const db = makeMockDb({
      patient: { id: PATIENT_ID, pflegeGrad: "pg0", kostentraegerId: "kt-1" },
    });
    const result = await runPrecheck(db, {
      zusatzleistungen: [
        { code: "STURZ_DOKUMENTATION", description: "Sturzdoku" }, // OK
        { code: "ZUSATZ_KOERPERPFLEGE_ERWEITERT", description: "Dusche" }, // ABGELEHNT
      ],
    });
    expect(result.overallStatus).toBe("ABGELEHNT");
    expect(result.mdkCompliant).toBe(false);
  });

  it("is WARNUNG if worst item is WARNUNG (no ABGELEHNT)", async () => {
    const db = makeMockDb({});
    const result = await runPrecheck(db, {
      zusatzleistungen: [
        { code: "STURZ_DOKUMENTATION", description: "Sturzdoku" }, // OK
        { code: "ZUSATZ_WUNDVERSORGUNG", description: "Wundversorgung" }, // WARNUNG
      ],
    });
    expect(result.overallStatus).toBe("WARNUNG");
    expect(result.mdkCompliant).toBe(true);
  });

  it("checkedAt is a valid ISO datetime", async () => {
    const db = makeMockDb({});
    const result = await runPrecheck(db, {
      zusatzleistungen: [
        { code: "STURZ_DOKUMENTATION", description: "Sturzdoku" },
      ],
    });
    expect(() => new Date(result.checkedAt)).not.toThrow();
    expect(new Date(result.checkedAt).getFullYear()).toBeGreaterThan(2020);
  });
});
