// Claude NLP processor: raw transcript → structured SGB XI documentation fields
// Hallucination guard: only extracts from transcript, never invents values.

import Anthropic from "@anthropic-ai/sdk";
import type { StructuredDocument } from "../schemas/index.js";
<<<<<<< HEAD
import { anthropicCircuitBreaker } from "./circuit-breaker.js";
=======
>>>>>>> develop

// Zusatzleistungs-Signale keyword catalog (Konzept Section 2.4)
const ZUSATZLEISTUNG_KEYWORDS: Record<string, string> = {
  wundversorgung: "ZL-Wundversorgung",
  wunde: "ZL-Wundversorgung",
  verband: "ZL-Wundversorgung",
  kompressionsstrumpf: "ZL-Kompressionsstrümpfe",
  kompressionsstrümpfe: "ZL-Kompressionsstrümpfe",
  "blutzucker messen": "ZL-BZ-Messung",
  "blutzucker gemessen": "ZL-BZ-Messung",
  "bz gemessen": "ZL-BZ-Messung",
  injekt: "ZL-Injektion",
  "subkutan injiziert": "ZL-Injektion",
  insulin: "ZL-Injektion",
  katheter: "ZL-Katheter",
  "katheter gewechselt": "ZL-Katheter",
  infusion: "ZL-Infusion",
  tracheo: "ZL-Tracheostoma",
  peg: "ZL-PEG-Sonde",
  sondennahrung: "ZL-PEG-Sonde",
  stomapflege: "ZL-Stomapflege",
  stoma: "ZL-Stomapflege",
};

// Sturz-Erkennung keywords — also exported for use in on-demand detection routes
export const FALL_KEYWORDS = [
  "gestürzt",
  "sturz",
  "gefallen",
  "hingefallen",
  "zu boden",
  "auf dem boden",
  "lag auf dem boden",
  "stürzte",
];

export function detectFallFromText(text: string): boolean {
  const lower = text.toLowerCase();
  return FALL_KEYWORDS.some((kw) => lower.includes(kw));
}

const SYSTEM_PROMPT = `Du bist ein spezialisierter KI-Assistent für ambulante Pflegedokumentation nach SGB XI.

Deine Aufgabe: Extrahiere aus einem Pflegekraft-Transkript die strukturierten Dokumentationsfelder.

FELDER:
- leistungskomplexe: Array von Strings, z.B. ["LK 1", "LK 3"] — nur erkannte LK aufnehmen
- vitalzeichen: Objekt mit gemessenen Werten, z.B. {"blutdruck": "120/80", "puls": 72, "temperatur": 36.8}
- besonderheiten: Freitext für besondere Vorkommnisse, Patientenstatus, Abweichungen
- medikamentengabe: Array von Objekten [{name, dosis, route}] — nur wenn explizit erwähnt
- dauer_minuten: Ganzzahl Besuchsdauer in Minuten — nur wenn explizit genannt
- sturz_erkannt: boolean — true wenn Sturz oder Sturzereignis im Transkript erwähnt wird
- blutzucker: Zahl oder String mit Einheit (z.B. 5.4 oder "108 mg/dL") — nur wenn explizit gemessen
- zusatzleistungen: Array von Strings — erkannte Zusatzleistungen aus dem Text (z.B. ["ZL-Wundversorgung"])

STRIKTE REGELN:
1. Erfinde KEINE Informationen — extrahiere nur was im Transkript steht
2. Falls ein Feld nicht erwähnt wird: Feld weglassen oder leeres Array zurückgeben
3. Leistungskomplexe normalisieren: "LK1", "Leistungskomplex 1", "LK 1" → alle als "LK 1" ausgeben
4. Vitalzeichen mit Einheiten extrahieren falls vorhanden
5. Blutzucker (BZ): "5,4 mmol" → 5.4, "108 mg/dL" → "108 mg/dL", "Zucker war 6.2" → 6.2
6. sturz_erkannt: true wenn Wörter wie "gestürzt", "Sturz", "gefallen", "zu Boden" vorkommen
7. Ausgabe ausschließlich als valides JSON-Objekt — kein Markdown, kein Kommentar

ANTWORTFORMAT (JSON-Objekt):
{
  "leistungskomplexe": [],
  "vitalzeichen": {},
  "besonderheiten": "",
  "medikamentengabe": [],
  "dauer_minuten": null,
  "sturz_erkannt": false,
  "blutzucker": null,
  "zusatzleistungen": []
}`;

const FEW_SHOT_EXAMPLES = [
  {
    input:
      "Patient Müller, Grundpflege abgeschlossen, Dauer ca. 35 Minuten. Blutdruck war 120 zu 80, Puls 72. Patient klagte über leichte Knieschmerzen. LK 1 und LK 3.",
    output: JSON.stringify({
      leistungskomplexe: ["LK 1", "LK 3"],
      vitalzeichen: { blutdruck: "120/80", puls: 72 },
      besonderheiten: "Patient klagte über leichte Knieschmerzen",
      medikamentengabe: [],
      dauer_minuten: 35,
      sturz_erkannt: false,
      blutzucker: null,
      zusatzleistungen: [],
    }),
  },
  {
    input:
      "Behandlungspflege bei Frau Schmidt. Leistungskomplex 10, Metformin 500mg oral gegeben. Temperatur 37.2 Grad. Keine Besonderheiten. War ungefähr 20 Minuten.",
    output: JSON.stringify({
      leistungskomplexe: ["LK 10"],
      vitalzeichen: { temperatur: 37.2 },
      besonderheiten: "Keine Besonderheiten",
      medikamentengabe: [{ name: "Metformin", dosis: "500mg", route: "oral" }],
      dauer_minuten: 20,
      sturz_erkannt: false,
      blutzucker: null,
      zusatzleistungen: [],
    }),
  },
  {
    input:
      "Herr Weber ist heute gestürzt, lag auf dem Boden. LK 1 und LK 5. Blutzucker war 6.2 mmol/L. Wunde am Knie versorgt. Insulin subkutan injiziert. Blutdruck 135 zu 85. 45 Minuten Einsatz.",
    output: JSON.stringify({
      leistungskomplexe: ["LK 1", "LK 5"],
      vitalzeichen: { blutdruck: "135/85" },
      besonderheiten: "Patient gestürzt, lag auf dem Boden. Wunde am Knie versorgt.",
      medikamentengabe: [{ name: "Insulin", dosis: "", route: "subkutan" }],
      dauer_minuten: 45,
      sturz_erkannt: true,
      blutzucker: 6.2,
      zusatzleistungen: ["ZL-Wundversorgung", "ZL-Injektion", "ZL-BZ-Messung"],
    }),
  },
];

export class NlpProcessor {
  private client: Anthropic;

  constructor() {
    const apiKey = process.env["ANTHROPIC_API_KEY"];
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY is required");
    this.client = new Anthropic({ apiKey });
  }

  async extractStructuredDoc(transcript: string): Promise<StructuredDocument> {
<<<<<<< HEAD
    // Cache system prompt + all few-shot pairs; only the dynamic transcript turn is billed at full price.
    const lastIdx = FEW_SHOT_EXAMPLES.length - 1;
    const fewShotMessages = FEW_SHOT_EXAMPLES.flatMap((ex, i) => [
      { role: "user" as const, content: `Transkript: ${ex.input}` },
      i < lastIdx
        ? { role: "assistant" as const, content: ex.output }
        : {
            role: "assistant" as const,
            content: [
              {
                type: "text" as const,
                text: ex.output,
                cache_control: { type: "ephemeral" as const },
              },
            ],
          },
    ]);

    const response = await anthropicCircuitBreaker.execute(() =>
      this.client.messages.create(
        {
          model: "claude-sonnet-4-6",
          max_tokens: 1024,
          system: [
            {
              type: "text",
              text: SYSTEM_PROMPT,
              cache_control: { type: "ephemeral" },
            },
          ],
          messages: [
            ...fewShotMessages,
            { role: "user" as const, content: `Transkript: ${transcript}` },
          ],
        },
        { timeout: 25_000 }
      )
    );
=======
    const userContent = [
      ...FEW_SHOT_EXAMPLES.flatMap((ex) => [
        { role: "user" as const, content: `Transkript: ${ex.input}` },
        { role: "assistant" as const, content: ex.output },
      ]),
      {
        role: "user" as const,
        content: `Transkript: ${transcript}`,
      },
    ];

    const response = await this.client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: userContent,
    });
>>>>>>> develop

    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      throw new Error("Claude returned no text content");
    }

    const raw = textBlock.text.trim();
    const jsonStr = raw.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(jsonStr);
    } catch {
      throw new Error(`Claude output is not valid JSON: ${raw.slice(0, 200)}`);
    }

    const claudeResult: StructuredDocument = {
      leistungskomplexe: Array.isArray(parsed["leistungskomplexe"])
        ? (parsed["leistungskomplexe"] as string[])
        : [],
      vitalzeichen:
        parsed["vitalzeichen"] && typeof parsed["vitalzeichen"] === "object"
          ? (parsed["vitalzeichen"] as Record<string, unknown>)
          : undefined,
      besonderheiten:
        typeof parsed["besonderheiten"] === "string" && parsed["besonderheiten"]
          ? parsed["besonderheiten"]
          : undefined,
      medikamentengabe: Array.isArray(parsed["medikamentengabe"])
        ? (parsed["medikamentengabe"] as Array<Record<string, unknown>>)
        : undefined,
      dauer_minuten:
        typeof parsed["dauer_minuten"] === "number" && parsed["dauer_minuten"] > 0
          ? parsed["dauer_minuten"]
          : undefined,
      sturz_erkannt: parsed["sturz_erkannt"] === true ? true : undefined,
      blutzucker:
        parsed["blutzucker"] !== null && parsed["blutzucker"] !== undefined
          ? (parsed["blutzucker"] as string | number)
          : undefined,
      zusatzleistungen: Array.isArray(parsed["zusatzleistungen"])
        ? (parsed["zusatzleistungen"] as string[])
        : undefined,
    };

    // Keyword-based safety net: run deterministic checks in addition to Claude
    // to catch fall and Zusatzleistungen signals Claude may have missed.
    return this._applyKeywordSafetyNet(transcript, claudeResult);
  }

<<<<<<< HEAD
=======
  /**
   * Deterministic keyword scan applied on top of Claude extraction.
   * Adds fall detection and Zusatzleistungs-Signale that Claude may have missed
   * due to creative phrasing. Claude results always take precedence; this only
   * adds missing signals, never removes existing ones.
   */
>>>>>>> develop
  private _applyKeywordSafetyNet(
    transcript: string,
    result: StructuredDocument
  ): StructuredDocument {
    const lower = transcript.toLowerCase();

    const sturzFromKeywords = FALL_KEYWORDS.some((kw) => lower.includes(kw));
    const sturzErkannt = result.sturz_erkannt === true || sturzFromKeywords;

    const detectedZL = new Set<string>(result.zusatzleistungen ?? []);
    for (const [keyword, zlCode] of Object.entries(ZUSATZLEISTUNG_KEYWORDS)) {
      if (lower.includes(keyword)) {
        detectedZL.add(zlCode);
      }
    }

    return {
      ...result,
      sturz_erkannt: sturzErkannt || undefined,
      zusatzleistungen: detectedZL.size > 0 ? [...detectedZL] : undefined,
    };
  }
}
