import { describe, it, expect } from "vitest";
import { VerordnungQrParser } from "../services/VerordnungQrParser.js";

const parser = new VerordnungQrParser();

// ── FHIR Bundle R4 ────────────────────────────────────────────────────────────

describe("VerordnungQrParser — FHIR R4", () => {
  it("parses a minimal FHIR ServiceRequest bundle", () => {
    const bundle = {
      resourceType: "Bundle",
      entry: [
        {
          resource: {
            resourceType: "Patient",
            name: [{ given: ["Anna"], family: "Müller" }],
            birthDate: "1945-06-15",
            identifier: [
              {
                type: { coding: [{ code: "VN" }] },
                value: "A123456789",
              },
            ],
          },
        },
        {
          resource: {
            resourceType: "ServiceRequest",
            authoredOn: "2025-03-01",
            reasonCode: [
              {
                coding: [
                  { system: "http://fhir.de/CodeSystem/icd10-gm", code: "I10" },
                ],
              },
            ],
          },
        },
        {
          resource: {
            resourceType: "Practitioner",
            name: [{ family: "Schulz", given: ["Dr. Karl"] }],
            identifier: [
              { type: { coding: [{ code: "LANR" }] }, value: "123456789" },
            ],
          },
        },
      ],
    };

    const result = parser.parse(JSON.stringify(bundle));

    expect(result.parseFormat).toBe("fhir_r4");
    expect(result.ausstellungsDatum).toBe("2025-03-01");
    expect(result.patientVorname).toBe("Anna");
    expect(result.patientNachname).toBe("Müller");
    expect(result.patientGeburtsdatum).toBe("1945-06-15");
    expect(result.patientVersichertennummer).toBe("A123456789");
    expect(result.diagnoseIcd).toContain("I10");
    expect(result.arztLanr).toBe("123456789");
    expect(result.arztName).toContain("Schulz");
  });

  it("falls back to SONSTIGES on malformed FHIR JSON", () => {
    const result = parser.parse('{"resourceType":"Bundle","entry":[]}');
    expect(result.parseFormat).toBe("fhir_r4");
    expect(result.verordnungArt).toBe("HKP");
  });
});

// ── BM8 DataMatrix ───────────────────────────────────────────────────────────

describe("VerordnungQrParser — BM8 DataMatrix", () => {
  it("parses BM8 pipe-delimited format", () => {
    const payload =
      "BM8|123456789|789012345|01032025|Schmidt|Hans|15061945|A987654321|I10;E11";

    const result = parser.parse(payload);

    expect(result.parseFormat).toBe("bm8_datamatrix");
    expect(result.arztBsnr).toBe("123456789");
    expect(result.arztLanr).toBe("789012345");
    expect(result.ausstellungsDatum).toBe("2025-03-01");
    expect(result.patientNachname).toBe("Schmidt");
    expect(result.patientVorname).toBe("Hans");
    expect(result.patientGeburtsdatum).toBe("1945-06-15");
    expect(result.patientVersichertennummer).toBe("A987654321");
    expect(result.diagnoseIcd).toContain("I10");
    expect(result.diagnoseIcd).toContain("E11");
  });
});

// ── Plaintext fallback ────────────────────────────────────────────────────────

describe("VerordnungQrParser — Plaintext fallback", () => {
  it("returns SONSTIGES for unrecognized input", () => {
    const result = parser.parse("This is just a plain text note.");
    expect(result.parseFormat).toBe("plaintext");
    expect(result.verordnungArt).toBe("SONSTIGES");
    expect(result.diagnoseIcd).toEqual([]);
    expect(result.leistungen).toEqual([]);
  });
});

// ── compareWithPatient ────────────────────────────────────────────────────────

describe("VerordnungQrParser — compareWithPatient", () => {
  const patient = {
    firstName: "Anna",
    lastName: "Müller",
    dateOfBirth: "1945-06-15",
    versichertenNummer: "A123456789",
  };

  it("returns empty array when all fields match", () => {
    const parsed = {
      verordnungArt: "HKP" as const,
      ausstellungsDatum: "2025-03-01",
      diagnoseIcd: [],
      leistungen: [],
      patientVorname: "Anna",
      patientNachname: "Müller",
      patientGeburtsdatum: "1945-06-15",
      patientVersichertennummer: "A123456789",
      parseFormat: "fhir_r4" as const,
    };
    expect(parser.compareWithPatient(parsed, patient)).toEqual([]);
  });

  it("detects Nachname mismatch (case-insensitive)", () => {
    const parsed = {
      verordnungArt: "HKP" as const,
      ausstellungsDatum: "2025-03-01",
      diagnoseIcd: [],
      leistungen: [],
      patientNachname: "Mueller",
      parseFormat: "fhir_r4" as const,
    };
    const mismatches = parser.compareWithPatient(parsed, patient);
    expect(mismatches).toHaveLength(1);
    expect(mismatches[0]!.field).toBe("nachname");
    expect(mismatches[0]!.qrValue).toBe("Mueller");
  });

  it("detects multiple mismatches", () => {
    const parsed = {
      verordnungArt: "HKP" as const,
      ausstellungsDatum: "2025-03-01",
      diagnoseIcd: [],
      leistungen: [],
      patientVorname: "Hannah",
      patientGeburtsdatum: "1946-01-01",
      patientVersichertennummer: "WRONG",
      parseFormat: "fhir_r4" as const,
    };
    const mismatches = parser.compareWithPatient(parsed, patient);
    const fields = mismatches.map((m) => m.field);
    expect(fields).toContain("vorname");
    expect(fields).toContain("geburtsdatum");
    expect(fields).toContain("versichertennummer");
  });

  it("ignores missing QR fields (no false positives)", () => {
    const parsed = {
      verordnungArt: "HKP" as const,
      ausstellungsDatum: "2025-03-01",
      diagnoseIcd: [],
      leistungen: [],
      parseFormat: "plaintext" as const,
    };
    expect(parser.compareWithPatient(parsed, patient)).toEqual([]);
  });
});
