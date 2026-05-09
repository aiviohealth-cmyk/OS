// STT client — sends audio to faster-whisper sidecar (STT_SERVICE_URL env var)
// Audio is never persisted: sent in-memory, transcript returned, buffer discarded.

export interface TranscriptResult {
  text: string;
  language: string;
  duration_seconds: number;
}

export class SttClient {
  private serviceUrl: string;

  constructor() {
    this.serviceUrl = process.env["STT_SERVICE_URL"] ?? "http://localhost:8765";
  }

  async transcribe(
    audioBase64: string,
    format: string,
    locale: string,
  ): Promise<TranscriptResult> {
    const url = `${this.serviceUrl}/transcribe`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        audio_base64: audioBase64,
        format,
        language: locale.split("-")[0] ?? "de",
        // Custom Pflege vocabulary boost
        vocabulary_boost: [
          "Grundpflege",
          "Behandlungspflege",
          "Leistungskomplex",
          "Dekubitus",
          "Katheter",
          "Blutdruck",
          "Puls",
          "Pflegeplan",
          "SIS",
          "Medikamentengabe",
          "Vitalzeichen",
          "Mobilisation",
          "Kontraktur",
          "Inkontinenz",
          "Lagerung",
        ],
      }),
      signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new Error(`STT service error ${response.status}: ${body}`);
    }

    return response.json() as Promise<TranscriptResult>;
  }
}
