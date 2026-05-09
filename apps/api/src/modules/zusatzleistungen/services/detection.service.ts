// Zusatzleistungs-Erkennungs-Engine — concept Section 2.4 rules
// Pure service: no DB access. Caller resolves planned LKs and session timing.

import type {
  DetectionContext,
  ZusatzleistungDetection,
  ZusatzleistungRuleId,
} from "../schemas/index.js";

// ---- keyword tables (lowercase, German) ----
const WOUND_KEYWORDS = [
  "wunde",
  "wunden",
  "wundversorgung",
  "verbandswechsel",
  "verband",
  "verbände",
  "wundrand",
  "wundheilung",
  "wundexsudat",
  "kompresse",
  "kompressen",
  "wundauflage",
  "wundgebiet",
  "wundbehandlung",
];

const SHOWER_KEYWORDS = [
  "dusche",
  "duschen",
  "geduscht",
  "vollbad",
  "vollwäsche",
  "gebadet",
  "haare gewaschen",
  "haarwäsche",
];

const PARTIAL_KEYWORDS = [
  "teilwäsche",
  "körperpflege teilweise",
  "intimpflege",
  "handtuchbad",
  "waschen",
  "abgewaschen",
];

const PAIN_KEYWORDS = [
  "schmerz",
  "schmerzen",
  "schmerzend",
  "schmerzt",
  "tut weh",
  "weh",
  "schmerzscore",
  "nrs",
  "visuelle analog",
  "schmerzangabe",
  "brennt",
  "drückt",
  "sticht",
  "pein",
];

// LK code sets — NRW SGB XI catalog (exact codes after normalization)
// Wound care / Behandlungspflege LKs
const WOUND_LK_CODES = new Set([
  "lk27",
  "lk28",
  "lk29",
  "lk30",
  "lk31",
  "lk32",
  "lk33",
  "lk34",
  "lk35",
]);
// Full body hygiene LKs (Große Körperpflege)
const SHOWER_LK_CODES = new Set(["lk02"]);
// Partial hygiene LKs
const PARTIAL_LK_CODES = new Set(["lk01", "lk03", "lk04"]);

// Time overrun threshold: 25% over planned duration triggers detection
const OVERRUN_THRESHOLD_FACTOR = 1.25;

function normalizeLk(lk: string): string {
  const lower = lk.toLowerCase().replace(/\s+/g, "");
  // Pad single-digit numbers to prevent startsWith boundary issues: "lk2" → "lk02"
  return lower.replace(/^lk(\d)$/, "lk0$1");
}

function hasKeyword(text: string, keywords: string[]): boolean {
  const lower = text.toLowerCase();
  return keywords.some((kw) => lower.includes(kw));
}

function hasPlannedLk(
  plannedLkNumbers: string[],
  lkCodes: Set<string>,
): boolean {
  return plannedLkNumbers.some((lk) => lkCodes.has(normalizeLk(lk)));
}

export class ZusatzleistungsDetectionService {
  detect(ctx: DetectionContext): ZusatzleistungDetection[] {
    const detections: ZusatzleistungDetection[] = [];
    const searchText = [
      ctx.transcript,
      ctx.structuredDoc.besonderheiten ?? "",
    ].join(" ");

    // Rule 1: Wound care at unplanned body part
    const woundDetection = this.detectWoundUnplanned(
      searchText,
      ctx.plannedLkNumbers,
    );
    if (woundDetection) detections.push(woundDetection);

    // Rule 2: Time overrun
    const overrunDetection = this.detectTimeOverrun(ctx);
    if (overrunDetection) detections.push(overrunDetection);

    // Rule 3: Shower instead of partial wash
    const showerDetection = this.detectShowerInsteadPartial(
      searchText,
      ctx.plannedLkNumbers,
    );
    if (showerDetection) detections.push(showerDetection);

    // Rule 4: Fall mention → mandatory fall documentation field
    if (ctx.structuredDoc.sturz_erkannt === true) {
      detections.push(this.buildFallDetection());
    }

    // Rule 5: Pain mention → suggest pain documentation
    const painDetection = this.detectPainMention(searchText);
    if (painDetection) detections.push(painDetection);

    return detections;
  }

  private detectWoundUnplanned(
    searchText: string,
    plannedLkNumbers: string[],
  ): ZusatzleistungDetection | null {
    if (!hasKeyword(searchText, WOUND_KEYWORDS)) return null;

    // Only trigger if wound care LK is NOT already planned
    if (hasPlannedLk(plannedLkNumbers, WOUND_LK_CODES)) return null;

    return {
      ruleId: "WOUND_UNPLANNED_BODYPART" as ZusatzleistungRuleId,
      type: "suggested",
      code: "ZUSATZ_WUNDVERSORGUNG",
      title: "Wundversorgung — nicht geplant",
      description:
        "Wundversorgung erwähnt, aber kein Behandlungspflege-LK im Vertrag geplant. " +
        "Ggf. Zusatzleistung dokumentieren und mit Arztverordnung abklären.",
      lkSuggestion: "LK27",
    };
  }

  private detectTimeOverrun(
    ctx: DetectionContext,
  ): ZusatzleistungDetection | null {
    const planned = ctx.plannedDurationMinutes;
    const actual =
      ctx.sessionDurationMinutes ?? ctx.structuredDoc.dauer_minuten;

    if (!planned || !actual) return null;
    if (actual <= planned * OVERRUN_THRESHOLD_FACTOR) return null;

    const overrunMinutes = Math.round(actual - planned);
    return {
      ruleId: "TIME_OVERRUN" as ZusatzleistungRuleId,
      type: "suggested",
      code: "ZEITUEBERZIEHUNG",
      title: "Zeitüberschreitung dokumentieren",
      description:
        `Einsatzdauer (${actual} Min.) überschreitet geplante Zeit (${planned} Min.) ` +
        `um ${overrunMinutes} Min. Bitte Begründung dokumentieren.`,
    };
  }

  private detectShowerInsteadPartial(
    searchText: string,
    plannedLkNumbers: string[],
  ): ZusatzleistungDetection | null {
    if (!hasKeyword(searchText, SHOWER_KEYWORDS)) return null;

    // Only flag if planned LKs are partial-wash only (no full shower LK planned)
    const hasPlannedShower = hasPlannedLk(plannedLkNumbers, SHOWER_LK_CODES);
    const hasPlannedPartial = hasPlannedLk(plannedLkNumbers, PARTIAL_LK_CODES);

    // If shower is already planned, no Zusatz needed
    if (hasPlannedShower) return null;

    // If partial is planned but shower keywords found → upgrade detected
    if (!hasPlannedPartial) {
      // Transcript mentions shower with no hygiene LK at all — still flag it
    }

    return {
      ruleId: "SHOWER_INSTEAD_PARTIAL" as ZusatzleistungRuleId,
      type: "suggested",
      code: "ZUSATZ_KOERPERPFLEGE_ERWEITERT",
      title: "Körperpflege erweitert (Dusche statt Teilwäsche)",
      description:
        "Dusche/Vollbad durchgeführt, obwohl nur Teilwäsche geplant war. " +
        "Bitte als Große Körperpflege (LK 2) dokumentieren.",
      lkSuggestion: "LK02",
    };
  }

  private buildFallDetection(): ZusatzleistungDetection {
    return {
      ruleId: "FALL_MENTION" as ZusatzleistungRuleId,
      type: "required",
      code: "STURZ_DOKUMENTATION",
      title: "Sturzdokumentation erforderlich",
      description:
        "Ein Sturzereignis wurde erkannt. Sturzprotokoll muss ausgefüllt werden " +
        "(Ort, Zeitpunkt, Verletzung, Maßnahmen).",
      requiresDocField: "fall_documentation",
    };
  }

  private detectPainMention(
    searchText: string,
  ): ZusatzleistungDetection | null {
    if (!hasKeyword(searchText, PAIN_KEYWORDS)) return null;

    return {
      ruleId: "PAIN_MENTION" as ZusatzleistungRuleId,
      type: "suggested",
      code: "SCHMERZ_DOKUMENTATION",
      title: "Schmerzdokumentation empfohlen",
      description:
        "Schmerzangaben wurden erkannt. Bitte Schmerzlokalisation, Intensität (NRS 0–10) " +
        "und Maßnahmen dokumentieren.",
      requiresDocField: "pain_documentation",
    };
  }
}
