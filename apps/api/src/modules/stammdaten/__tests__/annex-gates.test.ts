import { describe, it, expect, vi, beforeEach } from "vitest";
import { AnnexService } from "../services/annex.js";

const TENANT_ID = "tenant-test-001" as any;

function makeService() {
  return new AnnexService(TENANT_ID);
}

/** Stub getConsentStatus so we don't need a DB connection for gate logic tests. */
function stubConsentStatus(
  svc: AnnexService,
  status: {
    contractId?: string | null;
    annexA?: Date | null;
    annexB?: Date | null;
    annexC?: Date | null;
    annexD?: Date | null;
  },
) {
  // Use "contract-1" only when contractId was not provided at all (undefined).
  const contractId = "contractId" in status ? status.contractId : "contract-1";
  vi.spyOn(svc, "getConsentStatus").mockResolvedValue({
    contractId: contractId ?? null,
    annexA: status.annexA ?? null,
    annexB: status.annexB ?? null,
    annexC: status.annexC ?? null,
    annexD: status.annexD ?? null,
  });
}

const NOW = new Date("2026-05-01T10:00:00Z");

describe("AnnexService — canStartVoice", () => {
  let svc: AnnexService;
  beforeEach(() => {
    svc = makeService();
  });

  it("blocks when no active contract exists", async () => {
    stubConsentStatus(svc, { contractId: null });
    const result = await svc.canStartVoice("patient-1");
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("NO_ACTIVE_CONTRACT");
  });

  it("blocks when both Annex A and C are missing", async () => {
    stubConsentStatus(svc, { annexA: null, annexC: null });
    const result = await svc.canStartVoice("patient-1");
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("ANNEX_A_AND_C_MISSING");
  });

  it("blocks when only Annex A is missing", async () => {
    stubConsentStatus(svc, { annexA: null, annexC: NOW });
    const result = await svc.canStartVoice("patient-1");
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("ANNEX_A_MISSING");
  });

  it("blocks when only Annex C is missing", async () => {
    stubConsentStatus(svc, { annexA: NOW, annexC: null });
    const result = await svc.canStartVoice("patient-1");
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("ANNEX_C_MISSING");
  });

  it("allows when both Annex A and C are signed", async () => {
    stubConsentStatus(svc, { annexA: NOW, annexC: NOW });
    const result = await svc.canStartVoice("patient-1");
    expect(result.allowed).toBe(true);
    expect(result.reason).toBe("OK");
  });
});

describe("AnnexService — canUploadPhoto", () => {
  let svc: AnnexService;
  beforeEach(() => {
    svc = makeService();
  });

  it("blocks when no active contract exists", async () => {
    stubConsentStatus(svc, { contractId: null });
    const result = await svc.canUploadPhoto("patient-1");
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("NO_ACTIVE_CONTRACT");
  });

  it("blocks when Annex B is missing", async () => {
    stubConsentStatus(svc, { annexB: null });
    const result = await svc.canUploadPhoto("patient-1");
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("ANNEX_B_MISSING");
  });

  it("allows when Annex B is signed", async () => {
    stubConsentStatus(svc, { annexB: NOW });
    const result = await svc.canUploadPhoto("patient-1");
    expect(result.allowed).toBe(true);
    expect(result.reason).toBe("OK");
  });
});
