import { beforeEach, describe, expect, it } from "vitest";
import { PiiScrubberService } from "../pii-scrubber.service";

describe("PiiScrubberService", () => {
  let service: PiiScrubberService;

  beforeEach(() => {
    service = new PiiScrubberService();
  });

  it("should scrub patient names", () => {
    const input = "Patient Max Mustermann has an appointment";
    const output = service.scrub(input);
    expect(output).toBe("Patient [REDACTED] has an appointment");
  });

  it("should scrub birth dates (DD.MM.YYYY)", () => {
    const input = "Geboren am 15.04.1985";
    const output = service.scrub(input);
    expect(output).toBe("Geboren am [REDACTED]");
  });

  it("should scrub birth dates (YYYY-MM-DD)", () => {
    const input = "Geboren am 1985-04-15";
    const output = service.scrub(input);
    expect(output).toBe("Geboren am [REDACTED]");
  });

  it("should scrub insurance numbers", () => {
    const input = "Versicherungsnummer: XY123456789012";
    const output = service.scrub(input);
    expect(output).toBe("Versicherungsnummer: [REDACTED]");
  });

  it("should scrub phone numbers", () => {
    const input = "Kontakt: 0176 12345678 oder +49 157 87654321";
    const output = service.scrub(input);
    expect(output).toBe("Kontakt: [REDACTED] oder [REDACTED]");
  });

  it("should scrub email addresses", () => {
    const input = "Bitte kontaktieren Sie mich unter max.mustermann@email.de";
    const output = service.scrub(input);
    expect(output).toBe("Bitte kontaktieren Sie mich unter [REDACTED]");
  });

  it("should leave non-PII text unchanged", () => {
    const input = "Keine personenbezogenen Daten enthalten";
    const output = service.scrub(input);
    expect(output).toBe(input);
  });
});
