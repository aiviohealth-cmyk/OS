// Claude NLP processor: raw transcript → structured SGB XI documentation fields
// Hallucination guard: only extracts from transcript, never invents values.

import Anthropic from "@anthropic-ai/sdk";
import type { StructuredDocument } from "../schemas/index.js";

const SYSTEM_PROMPT = `Du bist ein spezialisierter KI-Assistent für ambulante Pflegedokumentation nach SGB XI.

Deine Aufgabe: Extrahiere aus einem Pflegekraft-Transkript die strukturierten Dokumentationsfelder.

FELDER:
- leistungskomplexe: Array von Strings, z.B. ["LK 1", "LK 3"] — nur erkannte LK aufnehmen
- vitalzeichen: Objekt mit gemessenen Werten, z.B. {"blutdruck": "120/80", "puls": 72, "temperatur": 36.8}
- besonderheiten: Freitext für besondere Vorkommnisse, Patientenstatus, Abweichungen
- medikamentengabe: Array von Objekten [{name, dosis, route}] — nur wenn explizit erwähnt
- dauer_minuten: Ganzzahl Besuchsdauer in Minuten — nur wenn explizit genannt

STRIKTE REGELN:
1. Erfinde KEINE Informationen — extrahiere nur was im Transkript steht
2. Falls ein Feld nicht erwähnt wird: Feld weglassen oder leeres Array zurückgeben
3. Leistungskomplexe normalisieren: "LK1", "Leistungskomplex 1", "LK 1" → alle als "LK 1" ausgeben
4. Vitalzeichen mit Einheiten extrahieren falls vorhanden
5. Ausgabe ausschließlich als valides JSON-Objekt — kein Markdown, kein Kommentar

ANTWORTFORMAT (JSON-Objekt):
{
  "leistungskomplexe": [],
  "vitalzeichen": {},
  "besonderheiten": "",
  "medikamentengabe": [],
  "dauer_minuten": null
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

    const response = await this.client.messages.create({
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
    });

    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      throw new Error("Claude returned no text content");
    }

    const raw = textBlock.text.trim();
    // Strip markdown code fences if present
    const jsonStr = raw.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(jsonStr);
    } catch {
      throw new Error(`Claude output is not valid JSON: ${raw.slice(0, 200)}`);
    }

    return {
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
    };
  }
}
