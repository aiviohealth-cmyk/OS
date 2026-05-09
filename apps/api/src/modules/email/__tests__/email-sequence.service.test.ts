import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock @aivio/db so EmailSequenceService can be imported without DATABASE_URL.
// The token utility methods under test are pure (no DB calls), so the mock
// only needs to provide the imported symbols without throwing.
vi.mock("@aivio/db", () => ({
  db: {},
  users: {},
  emailSequenceEnrollments: {},
  emailSequenceLogs: {},
  emailPreferences: {},
  eq: vi.fn(),
  and: vi.fn(),
  inArray: vi.fn(),
}));

// Also mock EventsService to keep the test focused on token logic.
vi.mock("../../events/service.js", () => ({
  EventsService: vi.fn(() => ({ track: vi.fn() })),
}));

import { EmailSequenceService } from "../services/email-sequence.service.js";

process.env["EMAIL_TOKEN_SECRET"] = "test-secret-for-unit-tests";

describe("EmailSequenceService — token utilities", () => {
  let svc: EmailSequenceService;

  beforeEach(() => {
    svc = new EmailSequenceService();
  });

  it("generateTrackingToken produces a non-empty dot-delimited string", () => {
    const token = svc.generateTrackingToken({
      userId: "user-123",
      sequenceId: "voice_q2",
      emailId: "voice_activation_day3",
      day: 3,
      type: "open",
      nonce: "abc123",
    });

    expect(typeof token).toBe("string");
    expect(token.length).toBeGreaterThan(10);
    // Format: <base64url-payload>.<base64url-signature>
    expect(token.split(".")).toHaveLength(2);
  });

  it("verifyTrackingToken round-trips the full payload", () => {
    const payload = {
      userId: "user-abc",
      sequenceId: "voice_q2",
      emailId: "voice_activation_day5",
      day: 5,
      type: "click" as const,
      nonce: "nonce99",
    };

    const token = svc.generateTrackingToken(payload);
    const decoded = svc.verifyTrackingToken(token);

    expect(decoded).toEqual(payload);
  });

  it("verifyTrackingToken returns null for a tampered signature", () => {
    const token = svc.generateTrackingToken({
      userId: "u1",
      sequenceId: "seq1",
      emailId: "e1",
      day: 7,
      type: "unsubscribe",
      nonce: "x",
    });

    const [payload] = token.split(".");
    expect(svc.verifyTrackingToken(`${payload}.invalidsig`)).toBeNull();
  });

  it("verifyTrackingToken returns null for malformed input (no dot separator)", () => {
    expect(svc.verifyTrackingToken("nodothere")).toBeNull();
  });

  it("verifyTrackingToken returns null for empty string", () => {
    expect(svc.verifyTrackingToken("")).toBeNull();
  });

  it("generateUnsubscribeToken encodes type=unsubscribe, userId, and sequenceId", () => {
    const token = svc.generateUnsubscribeToken("user-xyz", "voice_q2");
    const decoded = svc.verifyTrackingToken(token);

    expect(decoded).not.toBeNull();
    expect(decoded!.type).toBe("unsubscribe");
    expect(decoded!.userId).toBe("user-xyz");
    expect(decoded!.sequenceId).toBe("voice_q2");
  });

  it("successive unsubscribe tokens for the same user differ (random nonce)", () => {
    const t1 = svc.generateUnsubscribeToken("u", "s");
    const t2 = svc.generateUnsubscribeToken("u", "s");
    expect(t1).not.toBe(t2);
  });

  it("throws when EMAIL_TOKEN_SECRET is absent", () => {
    const saved = process.env["EMAIL_TOKEN_SECRET"];
    // biome-ignore lint/performance/noDelete: process.env is special — setting to undefined stores string "undefined" (truthy); delete truly removes the key
    delete process.env["EMAIL_TOKEN_SECRET"];

    expect(() =>
      new EmailSequenceService().generateTrackingToken({
        userId: "u",
        sequenceId: "s",
        emailId: "e",
        day: 3,
        type: "open",
        nonce: "n",
      }),
    ).toThrow("EMAIL_TOKEN_SECRET is required");

    process.env["EMAIL_TOKEN_SECRET"] = saved!;
  });
});
