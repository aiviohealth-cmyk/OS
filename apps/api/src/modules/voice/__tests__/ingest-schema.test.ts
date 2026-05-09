import { describe, it, expect } from "vitest";
import { VoiceIngestRequestSchema } from "../schemas/index.js";

const VALID_BASE = {
  patientId: "a1b2c3d4-0000-0000-0000-000000000001",
  context: {
    caregiverId: "a1b2c3d4-0000-0000-0000-000000000002",
    locale: "de-DE",
  },
  transcript:
    "Grundpflege LK 1 abgeschlossen. Blutdruck 120 zu 80. 35 Minuten.",
};

describe("VoiceIngestRequestSchema", () => {
  it("accepts minimal valid request", () => {
    const result = VoiceIngestRequestSchema.safeParse(VALID_BASE);
    expect(result.success).toBe(true);
  });

  it("accepts full request with speaker segments and metadata", () => {
    const full = {
      ...VALID_BASE,
      visitId: "a1b2c3d4-0000-0000-0000-000000000003",
      speakerSegments: [
        {
          speaker: "SPEAKER_0",
          start: 0.0,
          end: 5.0,
          text: "Grundpflege LK 1 abgeschlossen.",
        },
        { speaker: "SPEAKER_1", start: 5.0, end: 7.0, text: "Danke." },
      ],
      caregiverSpeaker: "SPEAKER_0",
      caregiverTranscript: "Grundpflege LK 1 abgeschlossen.",
      audioMetadata: {
        durationSeconds: 300,
        languageCode: "de",
        processingTimeSeconds: 42.1,
        whisperModel: "small",
        pipelineVersion: "1.0.0",
        sampleRate: 16000,
      },
    };
    const result = VoiceIngestRequestSchema.safeParse(full);
    expect(result.success).toBe(true);
  });

  it("rejects missing transcript", () => {
    const { transcript: _, ...noTranscript } = VALID_BASE;
    const result = VoiceIngestRequestSchema.safeParse(noTranscript);
    expect(result.success).toBe(false);
  });

  it("rejects empty transcript", () => {
    const result = VoiceIngestRequestSchema.safeParse({
      ...VALID_BASE,
      transcript: "",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid patientId", () => {
    const result = VoiceIngestRequestSchema.safeParse({
      ...VALID_BASE,
      patientId: "not-a-uuid",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid caregiverId", () => {
    const result = VoiceIngestRequestSchema.safeParse({
      ...VALID_BASE,
      context: { ...VALID_BASE.context, caregiverId: "not-a-uuid" },
    });
    expect(result.success).toBe(false);
  });

  it("rejects segment with negative start", () => {
    const result = VoiceIngestRequestSchema.safeParse({
      ...VALID_BASE,
      speakerSegments: [
        { speaker: "SPEAKER_0", start: -1.0, end: 3.0, text: "Test" },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("rejects audioMetadata with non-positive duration", () => {
    const result = VoiceIngestRequestSchema.safeParse({
      ...VALID_BASE,
      audioMetadata: {
        durationSeconds: 0,
        languageCode: "de",
        whisperModel: "small",
        pipelineVersion: "1.0.0",
      },
    });
    expect(result.success).toBe(false);
  });

  it("defaults locale to de-DE", () => {
    const input = {
      ...VALID_BASE,
      context: { caregiverId: VALID_BASE.context.caregiverId },
    };
    const result = VoiceIngestRequestSchema.safeParse(input);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.context.locale).toBe("de-DE");
    }
  });
});
