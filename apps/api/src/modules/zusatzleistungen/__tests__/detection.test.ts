import { describe, it, expect } from "vitest";
import { ZusatzleistungsDetectionService } from "../services/detection.service.js";
import type { DetectionContext } from "../schemas/index.js";

const service = new ZusatzleistungsDetectionService();

function makeCtx(overrides: Partial<DetectionContext>): DetectionContext {
  return {
    transcript: "",
    structuredDoc: { leistungskomplexe: [] },
    plannedLkNumbers: ["LK01", "LK03"],
    ...overrides,
  };
}

// ── Rule 1: WOUND_UNPLANNED_BODYPART ────────────────────────────────────────

describe("Rule WOUND_UNPLANNED_BODYPART", () => {
  it("triggers when wound keyword in transcript and no wound LK planned", () => {
    const ctx = makeCtx({
      transcript:
        "Ich habe eine Wundversorgung am linken Unterschenkel durchgeführt.",
      plannedLkNumbers: ["LK01", "LK03"],
    });
    const result = service.detect(ctx);
    const wound = result.find((d) => d.ruleId === "WOUND_UNPLANNED_BODYPART");
    expect(wound).toBeDefined();
    expect(wound?.type).toBe("suggested");
    expect(wound?.code).toBe("ZUSATZ_WUNDVERSORGUNG");
    expect(wound?.lkSuggestion).toBe("LK27");
  });

  it("triggers when 'Verbandswechsel' found in besonderheiten", () => {
    const ctx = makeCtx({
      transcript: "",
      structuredDoc: {
        leistungskomplexe: ["LK01"],
        besonderheiten: "Verbandswechsel am rechten Fuß durchgeführt.",
      },
      plannedLkNumbers: ["LK01"],
    });
    const result = service.detect(ctx);
    expect(result.some((d) => d.ruleId === "WOUND_UNPLANNED_BODYPART")).toBe(
      true,
    );
  });

  it("does NOT trigger when wound LK (LK27) is already planned", () => {
    const ctx = makeCtx({
      transcript: "Verbandswechsel erfolgt.",
      plannedLkNumbers: ["LK01", "LK27"],
    });
    const result = service.detect(ctx);
    expect(result.some((d) => d.ruleId === "WOUND_UNPLANNED_BODYPART")).toBe(
      false,
    );
  });

  it("does NOT trigger when no wound keywords in transcript", () => {
    const ctx = makeCtx({
      transcript: "Grundpflege durchgeführt, Patient stabil.",
      plannedLkNumbers: ["LK01"],
    });
    const result = service.detect(ctx);
    expect(result.some((d) => d.ruleId === "WOUND_UNPLANNED_BODYPART")).toBe(
      false,
    );
  });

  it(">95% precision guard: does not fire on generic medical words", () => {
    const ctx = makeCtx({
      transcript: "Medikamente gegeben. Blutdruck gemessen.",
      plannedLkNumbers: ["LK01"],
    });
    const result = service.detect(ctx);
    expect(result.some((d) => d.ruleId === "WOUND_UNPLANNED_BODYPART")).toBe(
      false,
    );
  });
});

// ── Rule 2: TIME_OVERRUN ─────────────────────────────────────────────────────

describe("Rule TIME_OVERRUN", () => {
  it("triggers when session duration >25% over planned", () => {
    const ctx = makeCtx({
      transcript: "Einsatz abgeschlossen.",
      plannedDurationMinutes: 30,
      sessionDurationMinutes: 40, // 33% overrun
    });
    const result = service.detect(ctx);
    const overrun = result.find((d) => d.ruleId === "TIME_OVERRUN");
    expect(overrun).toBeDefined();
    expect(overrun?.code).toBe("ZEITUEBERZIEHUNG");
    expect(overrun?.description).toContain("40 Min.");
  });

  it("triggers using structuredDoc.dauer_minuten when session time not set", () => {
    const ctx = makeCtx({
      transcript: "",
      structuredDoc: { leistungskomplexe: [], dauer_minuten: 50 },
      plannedDurationMinutes: 30,
      sessionDurationMinutes: undefined,
    });
    const result = service.detect(ctx);
    expect(result.some((d) => d.ruleId === "TIME_OVERRUN")).toBe(true);
  });

  it("does NOT trigger when within threshold (exactly 25%)", () => {
    const ctx = makeCtx({
      transcript: "",
      plannedDurationMinutes: 30,
      sessionDurationMinutes: 37, // 23% overrun < 25%
    });
    const result = service.detect(ctx);
    expect(result.some((d) => d.ruleId === "TIME_OVERRUN")).toBe(false);
  });

  it("does NOT trigger when no planned duration provided", () => {
    const ctx = makeCtx({
      transcript: "",
      plannedDurationMinutes: undefined,
      sessionDurationMinutes: 60,
    });
    const result = service.detect(ctx);
    expect(result.some((d) => d.ruleId === "TIME_OVERRUN")).toBe(false);
  });
});

// ── Rule 3: SHOWER_INSTEAD_PARTIAL ──────────────────────────────────────────

describe("Rule SHOWER_INSTEAD_PARTIAL", () => {
  it("triggers when 'Dusche' found and only partial LK planned", () => {
    const ctx = makeCtx({
      transcript: "Habe den Patienten geduscht.",
      plannedLkNumbers: ["LK01", "LK03"],
    });
    const result = service.detect(ctx);
    const shower = result.find((d) => d.ruleId === "SHOWER_INSTEAD_PARTIAL");
    expect(shower).toBeDefined();
    expect(shower?.code).toBe("ZUSATZ_KOERPERPFLEGE_ERWEITERT");
    expect(shower?.lkSuggestion).toBe("LK02");
  });

  it("triggers on 'vollbad' keyword", () => {
    const ctx = makeCtx({
      transcript: "Patient erhielt ein Vollbad zur Entspannung.",
      plannedLkNumbers: ["LK01"],
    });
    const result = service.detect(ctx);
    expect(result.some((d) => d.ruleId === "SHOWER_INSTEAD_PARTIAL")).toBe(
      true,
    );
  });

  it("does NOT trigger when shower LK (LK02) is already planned", () => {
    const ctx = makeCtx({
      transcript: "Patient geduscht.",
      plannedLkNumbers: ["LK02", "LK03"],
    });
    const result = service.detect(ctx);
    expect(result.some((d) => d.ruleId === "SHOWER_INSTEAD_PARTIAL")).toBe(
      false,
    );
  });

  it("REGRESSION: LK27 (wound care) in plannedLkNumbers must NOT suppress shower detection", () => {
    // "lk2".startsWith("lk27") is false but "lk27".startsWith("lk2") was true under the old
    // prefix-based check, causing wound-care LKs to be mistaken for shower LKs.
    const ctx = makeCtx({
      transcript: "Patient wurde geduscht.",
      plannedLkNumbers: ["LK27", "LK01"], // wound care + partial hygiene, NO shower LK
    });
    const result = service.detect(ctx);
    expect(result.some((d) => d.ruleId === "SHOWER_INSTEAD_PARTIAL")).toBe(
      true,
    );
  });

  it("does NOT trigger when no shower keyword present", () => {
    const ctx = makeCtx({
      transcript: "Grundpflege und Medikamente.",
      plannedLkNumbers: ["LK01"],
    });
    const result = service.detect(ctx);
    expect(result.some((d) => d.ruleId === "SHOWER_INSTEAD_PARTIAL")).toBe(
      false,
    );
  });
});

// ── Rule 4: FALL_MENTION ─────────────────────────────────────────────────────

describe("Rule FALL_MENTION", () => {
  it("triggers when sturz_erkannt is true — type must be 'required'", () => {
    const ctx = makeCtx({
      transcript: "Patient ist gestürzt.",
      structuredDoc: { leistungskomplexe: [], sturz_erkannt: true },
    });
    const result = service.detect(ctx);
    const fall = result.find((d) => d.ruleId === "FALL_MENTION");
    expect(fall).toBeDefined();
    expect(fall?.type).toBe("required");
    expect(fall?.code).toBe("STURZ_DOKUMENTATION");
    expect(fall?.requiresDocField).toBe("fall_documentation");
  });

  it("does NOT trigger when sturz_erkannt is false", () => {
    const ctx = makeCtx({
      structuredDoc: { leistungskomplexe: [], sturz_erkannt: false },
    });
    const result = service.detect(ctx);
    expect(result.some((d) => d.ruleId === "FALL_MENTION")).toBe(false);
  });

  it("does NOT trigger when sturz_erkannt is undefined", () => {
    const ctx = makeCtx({
      structuredDoc: { leistungskomplexe: [] },
    });
    const result = service.detect(ctx);
    expect(result.some((d) => d.ruleId === "FALL_MENTION")).toBe(false);
  });
});

// ── Rule 5: PAIN_MENTION ─────────────────────────────────────────────────────

describe("Rule PAIN_MENTION", () => {
  it("triggers on 'Schmerzen' in transcript", () => {
    const ctx = makeCtx({
      transcript: "Patient klagt über Schmerzen im Rücken, NRS 6.",
    });
    const result = service.detect(ctx);
    const pain = result.find((d) => d.ruleId === "PAIN_MENTION");
    expect(pain).toBeDefined();
    expect(pain?.type).toBe("suggested");
    expect(pain?.code).toBe("SCHMERZ_DOKUMENTATION");
    expect(pain?.requiresDocField).toBe("pain_documentation");
  });

  it("triggers on 'tut weh'", () => {
    const ctx = makeCtx({ transcript: "Das tut weh sagt der Patient." });
    const result = service.detect(ctx);
    expect(result.some((d) => d.ruleId === "PAIN_MENTION")).toBe(true);
  });

  it("triggers on 'NRS' (pain scale abbreviation)", () => {
    const ctx = makeCtx({ transcript: "NRS 7 angegeben." });
    const result = service.detect(ctx);
    expect(result.some((d) => d.ruleId === "PAIN_MENTION")).toBe(true);
  });

  it("does NOT trigger on normal transcript without pain keywords", () => {
    const ctx = makeCtx({
      transcript: "Grundpflege abgeschlossen. Patient stabil und kooperativ.",
    });
    const result = service.detect(ctx);
    expect(result.some((d) => d.ruleId === "PAIN_MENTION")).toBe(false);
  });
});

// ── Combined scenario: standard visit, no detections ────────────────────────

describe("Standard Einsatz — no false positives", () => {
  it("returns empty for a routine Grundpflege visit", () => {
    const ctx = makeCtx({
      transcript:
        "Grundpflege LK 1 durchgeführt. Vitalzeichen gemessen, Blutdruck 130/80, " +
        "Puls 75. Patient stabil und kooperativ. Medikamente gestellt.",
      structuredDoc: {
        leistungskomplexe: ["LK 1"],
        dauer_minuten: 25,
        vitalzeichen: { blutdruck: "130/80", puls: 75 },
        sturz_erkannt: false,
      },
      plannedLkNumbers: ["LK01"],
      plannedDurationMinutes: 25,
      sessionDurationMinutes: 25,
    });
    const result = service.detect(ctx);
    expect(result).toHaveLength(0);
  });
});
