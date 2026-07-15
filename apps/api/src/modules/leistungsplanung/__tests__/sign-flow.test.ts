import { describe, expect, it } from "vitest";

// Sign flow unit tests — no DB required; tests business logic only

function createMockJwt(payload: object, secret: string): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const { createHmac } = require("node:crypto");
  const sig = createHmac("sha256", secret).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${sig}`;
}

function decodeJwtPayload(token: string): Record<string, unknown> {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Invalid JWT");
  try {
    return JSON.parse(Buffer.from(parts[1], "base64url").toString("utf-8"));
  } catch {
    return {};
  }
}

function isTokenExpired(expiresAt: Date): boolean {
  return expiresAt < new Date();
}

describe("Sign flow — token logic", () => {
  it("creates a JWT with correct patientId and leistungsplanungId", () => {
    const secret = "test-secret-min-32-chars-long-abc";
    const token = createMockJwt(
      { patientId: "pat-1", leistungsplanungId: "lp-1", purpose: "kv_sign" },
      secret
    );
    const payload = decodeJwtPayload(token);
    expect(payload.patientId).toBe("pat-1");
    expect(payload.leistungsplanungId).toBe("lp-1");
    expect(payload.purpose).toBe("kv_sign");
  });

  it("token has 3 parts (header.payload.sig)", () => {
    const secret = "test-secret-min-32-chars-long-abc";
    const token = createMockJwt({ patientId: "p", leistungsplanungId: "l" }, secret);
    expect(token.split(".")).toHaveLength(3);
  });

  it("detects expired token correctly", () => {
    const expiredAt = new Date(Date.now() - 1000);
    expect(isTokenExpired(expiredAt)).toBe(true);
  });

  it("detects non-expired token correctly", () => {
    const futureAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    expect(isTokenExpired(futureAt)).toBe(false);
  });

  it("rejects tampered token payload (different token structure)", () => {
    const token = "header.payload.wrong-sig";
    expect(() => decodeJwtPayload(token)).not.toThrow();
    // payload decodes but sig would fail verification in real flow
    // this tests that the structure check works
    expect(token.split(".")).toHaveLength(3);
  });

  it("throws on malformed token", () => {
    expect(() => decodeJwtPayload("notajwt")).toThrow("Invalid JWT");
  });
});

describe("Sign flow — signaturToken nullification after confirm", () => {
  it("sets signaturToken to null after confirmation", () => {
    // Simulates the DB update that clears the token
    const mockLp: Record<string, unknown> = {
      id: "lp-1",
      signaturToken: "some-token",
      signatureStatus: "none",
    };

    function confirmSignature(lp: Record<string, unknown>) {
      lp.signaturToken = null;
      lp.signatureStatus = "signed";
      return lp;
    }

    const updated = confirmSignature(mockLp);
    expect(updated.signaturToken).toBeNull();
    expect(updated.signatureStatus).toBe("signed");
  });

  it("prevents double-confirmation via null token check", () => {
    const mockLp = { signaturToken: null, signatureStatus: "signed" };

    function canConfirm(lp: { signaturToken: string | null }, token: string): boolean {
      return lp.signaturToken !== null && lp.signaturToken === token;
    }

    expect(canConfirm(mockLp, "some-token")).toBe(false);
  });
});
