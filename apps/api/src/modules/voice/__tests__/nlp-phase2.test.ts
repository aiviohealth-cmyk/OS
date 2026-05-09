import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock Anthropic SDK before importing NlpProcessor
vi.mock("@anthropic-ai/sdk", () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      messages: {
        create: vi.fn(),
      },
    })),
  };
});

import Anthropic from "@anthropic-ai/sdk";
import { NlpProcessor } from "../services/nlp-processor.js";

function mockClaudeResponse(json: Record<string, unknown>) {
  const instance = new (Anthropic as any)();
  instance.messages.create.mockResolvedValue({
    content: [{ type: "text", text: JSON.stringify(json) }],
  });
  // NlpProcessor creates its own instance; patch the constructor mock
  (Anthropic as any).mockImplementation(() => instance);
  return instance;
}

describe("NlpProcessor Phase 2 — BZ, Sturz, Zusatzleistungen", () => {
  beforeEach(() => {
    process.env["ANTHROPIC_API_KEY"] = "test-key";
    vi.clearAllMocks();
  });

  describe("Blutzucker (BZ) extraction", () => {
    it("extracts numeric BZ value from Claude output", async () => {
      mockClaudeResponse({
        leistungskomplexe: ["LK 1"],
        vitalzeichen: {},
        besonderheiten: "",
        medikamentengabe: [],
        dauer_minuten: 20,
        sturz_erkannt: false,
        blutzucker: 6.2,
        zusatzleistungen: [],
      });
      const processor = new NlpProcessor();
      const result = await processor.extractStructuredDoc(
        "Blutzucker war 6.2 mmol. LK 1. 20 Minuten.",
      );
      expect(result.blutzucker).toBe(6.2);
    });

    it("extracts string BZ value with unit", async () => {
      mockClaudeResponse({
        leistungskomplexe: ["LK 1"],
        vitalzeichen: {},
        besonderheiten: "",
        medikamentengabe: [],
        dauer_minuten: 15,
        sturz_erkannt: false,
        blutzucker: "108 mg/dL",
        zusatzleistungen: [],
      });
      const processor = new NlpProcessor();
      const result = await processor.extractStructuredDoc(
        "BZ 108 mg/dL. LK 1. 15 Minuten.",
      );
      expect(result.blutzucker).toBe("108 mg/dL");
    });

    it("leaves blutzucker undefined when not mentioned", async () => {
      mockClaudeResponse({
        leistungskomplexe: ["LK 1"],
        vitalzeichen: {},
        besonderheiten: "",
        medikamentengabe: [],
        dauer_minuten: 15,
        sturz_erkannt: false,
        blutzucker: null,
        zusatzleistungen: [],
      });
      const processor = new NlpProcessor();
      const result = await processor.extractStructuredDoc(
        "LK 1. Grundpflege. 15 Minuten.",
      );
      expect(result.blutzucker).toBeUndefined();
    });
  });

  describe("Sturz-Erkennung", () => {
    it("detects fall via Claude output", async () => {
      mockClaudeResponse({
        leistungskomplexe: ["LK 1"],
        vitalzeichen: {},
        besonderheiten: "Patient gestürzt.",
        medikamentengabe: [],
        dauer_minuten: 30,
        sturz_erkannt: true,
        blutzucker: null,
        zusatzleistungen: [],
      });
      const processor = new NlpProcessor();
      const result = await processor.extractStructuredDoc(
        "Patient ist heute gestürzt. LK 1. 30 Minuten.",
      );
      expect(result.sturz_erkannt).toBe(true);
    });

    it("detects fall via keyword safety net when Claude misses it", async () => {
      mockClaudeResponse({
        leistungskomplexe: ["LK 1"],
        vitalzeichen: {},
        besonderheiten: "",
        medikamentengabe: [],
        dauer_minuten: 30,
        sturz_erkannt: false,
        blutzucker: null,
        zusatzleistungen: [],
      });
      const processor = new NlpProcessor();
      // Transcript explicitly mentions "gefallen" but Claude returned false
      const result = await processor.extractStructuredDoc(
        "Der Patient ist hingefallen. LK 1. 30 Minuten.",
      );
      expect(result.sturz_erkannt).toBe(true);
    });

    it("does not set sturz_erkannt when no fall mentioned", async () => {
      mockClaudeResponse({
        leistungskomplexe: ["LK 1"],
        vitalzeichen: {},
        besonderheiten: "",
        medikamentengabe: [],
        dauer_minuten: 20,
        sturz_erkannt: false,
        blutzucker: null,
        zusatzleistungen: [],
      });
      const processor = new NlpProcessor();
      const result = await processor.extractStructuredDoc(
        "Grundpflege LK 1 abgeschlossen. 20 Minuten.",
      );
      expect(result.sturz_erkannt).toBeUndefined();
    });
  });

  describe("Zusatzleistungs-Signale keyword safety net", () => {
    it("detects wound care keyword", async () => {
      mockClaudeResponse({
        leistungskomplexe: ["LK 1"],
        vitalzeichen: {},
        besonderheiten: "",
        medikamentengabe: [],
        dauer_minuten: 25,
        sturz_erkannt: false,
        blutzucker: null,
        zusatzleistungen: [],
      });
      const processor = new NlpProcessor();
      const result = await processor.extractStructuredDoc(
        "Wundversorgung am Unterschenkel. LK 1. 25 Minuten.",
      );
      expect(result.zusatzleistungen).toContain("ZL-Wundversorgung");
    });

    it("detects insulin injection keyword", async () => {
      mockClaudeResponse({
        leistungskomplexe: ["LK 10"],
        vitalzeichen: {},
        besonderheiten: "",
        medikamentengabe: [
          { name: "Insulin", dosis: "10 IE", route: "subkutan" },
        ],
        dauer_minuten: 20,
        sturz_erkannt: false,
        blutzucker: 7.2,
        zusatzleistungen: ["ZL-Injektion"],
      });
      const processor = new NlpProcessor();
      const result = await processor.extractStructuredDoc(
        "Insulin subkutan injiziert. LK 10. 20 Minuten.",
      );
      expect(result.zusatzleistungen).toContain("ZL-Injektion");
    });

    it("merges Claude + keyword results without duplicates", async () => {
      mockClaudeResponse({
        leistungskomplexe: ["LK 1"],
        vitalzeichen: {},
        besonderheiten: "",
        medikamentengabe: [],
        dauer_minuten: 30,
        sturz_erkannt: false,
        blutzucker: null,
        zusatzleistungen: ["ZL-Wundversorgung"],
      });
      const processor = new NlpProcessor();
      // Transcript mentions both wound and compression stockings
      const result = await processor.extractStructuredDoc(
        "Wundversorgung und Kompressionsstrümpfe angelegt. LK 1. 30 Minuten.",
      );
      expect(result.zusatzleistungen).toContain("ZL-Wundversorgung");
      expect(result.zusatzleistungen).toContain("ZL-Kompressionsstrümpfe");
      // No duplicates
      const wundCount =
        result.zusatzleistungen?.filter((z) => z === "ZL-Wundversorgung")
          .length ?? 0;
      expect(wundCount).toBe(1);
    });
  });
});
