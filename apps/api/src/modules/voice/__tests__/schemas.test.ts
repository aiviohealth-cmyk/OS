import { describe, it, expect } from "vitest";
import {
  VoiceDocumentRequestSchema,
  VoiceDocumentConfirmSchema,
} from "../schemas/index.js";

describe("VoiceDocumentRequestSchema", () => {
  const validBase = {
    audio: "dGVzdA==",
    format: "webm",
    mimeType: "audio/webm;codecs=opus",
    patientId: "a1b2c3d4-0000-0000-0000-000000000001",
    context: {
      caregiverId: "a1b2c3d4-0000-0000-0000-000000000002",
    },
  };

  it("accepts valid request with required fields", () => {
    const result = VoiceDocumentRequestSchema.safeParse(validBase);
    expect(result.success).toBe(true);
  });

  it("defaults format to webm", () => {
    const { format, ...rest } = validBase;
    const result = VoiceDocumentRequestSchema.safeParse(rest);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.format).toBe("webm");
  });

  it("defaults locale to de-DE", () => {
    const result = VoiceDocumentRequestSchema.safeParse(validBase);
    if (result.success) expect(result.data.context.locale).toBe("de-DE");
  });

  it("accepts optional visitId as null", () => {
    const result = VoiceDocumentRequestSchema.safeParse({
      ...validBase,
      visitId: null,
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid patientId UUID", () => {
    const result = VoiceDocumentRequestSchema.safeParse({
      ...validBase,
      patientId: "not-a-uuid",
    });
    expect(result.success).toBe(false);
  });

  it("rejects empty audio", () => {
    const result = VoiceDocumentRequestSchema.safeParse({
      ...validBase,
      audio: "",
    });
    expect(result.success).toBe(false);
  });
});

describe("VoiceDocumentConfirmSchema", () => {
  it("accepts empty body", () => {
    const result = VoiceDocumentConfirmSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it("accepts partial overrides", () => {
    const result = VoiceDocumentConfirmSchema.safeParse({
      overrides: {
        leistungskomplexe: ["LK 1"],
        dauer_minuten: 30,
      },
    });
    expect(result.success).toBe(true);
  });

  it("rejects negative dauer_minuten", () => {
    const result = VoiceDocumentConfirmSchema.safeParse({
      overrides: { dauer_minuten: -5 },
    });
    expect(result.success).toBe(false);
  });
});
