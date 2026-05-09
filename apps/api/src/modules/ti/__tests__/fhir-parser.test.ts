import { describe, it, expect } from "vitest";
import { parseFhirEvoBundle, parseFhirAttachment } from "../evo/fhir-parser.js";

// Minimal KBV FHIR bundle factory helpers
function makeBundle(overrides: Record<string, unknown> = {}) {
  return {
    resourceType: "Bundle",
    id: "test-bundle-id",
    meta: {
      profile: ["https://fhir.kbv.de/StructureDefinition/KBV_PR_MIO_HM|1.0"],
    },
    entry: [],
    ...overrides,
  };
}

function makePatientEntry(kvnr: string) {
  return {
    resource: {
      resourceType: "Patient",
      identifier: [
        {
          type: { coding: [{ code: "GKV" }] },
          system: "http://fhir.de/sid/gkv/kvid-10",
          value: kvnr,
        },
      ],
    },
  };
}

function makePractitionerEntry(lanr: string, bsnr: string, name: string) {
  return {
    resource: {
      resourceType: "Practitioner",
      identifier: [
        { type: { coding: [{ code: "LANR" }] }, value: lanr },
        { type: { coding: [{ code: "BSNR" }] }, value: bsnr },
      ],
      name: [{ text: name }],
    },
  };
}

function makeCompositionEntry(date: string, category?: string) {
  return {
    resource: {
      resourceType: "Composition",
      date,
      ...(category ? { category: [{ coding: [{ code: category }] }] } : {}),
    },
  };
}

describe("parseFhirEvoBundle", () => {
  it("returns null for non-Bundle objects", () => {
    expect(parseFhirEvoBundle(null)).toBeNull();
    expect(parseFhirEvoBundle({ resourceType: "Patient" })).toBeNull();
    expect(parseFhirEvoBundle("string")).toBeNull();
    expect(parseFhirEvoBundle(42)).toBeNull();
  });

  it("returns null for unknown profile with no entries", () => {
    const bundle = makeBundle({
      meta: { profile: ["http://unknown.org/SomeProfile"] },
    });
    expect(parseFhirEvoBundle(bundle)).toBeNull();
  });

  it("parses Hilfsmittel bundle via KBV_PR_MIO_HM profile", () => {
    const bundle = makeBundle({
      meta: {
        profile: ["https://fhir.kbv.de/StructureDefinition/KBV_PR_MIO_HM|1.0"],
      },
      entry: [
        makeCompositionEntry("2026-03-01"),
        makePatientEntry("A123456789"),
        makePractitionerEntry("123456789", "987654321", "Dr. Müller"),
      ],
    });
    const result = parseFhirEvoBundle(bundle);
    expect(result).not.toBeNull();
    expect(result!.verordnungstyp).toBe("hilfsmittel");
    expect(result!.fhirBundleId).toBe("test-bundle-id");
    expect(result!.versichertenNummer).toBe("A123456789");
    expect(result!.arztLanr).toBe("123456789");
    expect(result!.arztBsnr).toBe("987654321");
    expect(result!.arztName).toBe("Dr. Müller");
    expect(result!.ausstelldatum).toBeInstanceOf(Date);
  });

  it("parses HKP bundle via KBV_PR_MIO_HKP profile", () => {
    const bundle = makeBundle({
      meta: {
        profile: ["https://fhir.kbv.de/StructureDefinition/KBV_PR_MIO_HKP|1.0"],
      },
      entry: [
        makeCompositionEntry("2026-01-15"),
        makePatientEntry("B987654321"),
      ],
    });
    const result = parseFhirEvoBundle(bundle);
    expect(result!.verordnungstyp).toBe("hkp");
    expect(result!.versichertenNummer).toBe("B987654321");
  });

  it("parses Heilmittel bundle via KBV_PR_MIO_Heilmittel profile", () => {
    const bundle = makeBundle({
      meta: {
        profile: [
          "https://fhir.kbv.de/StructureDefinition/KBV_PR_MIO_Heilmittel|1.0",
        ],
      },
      entry: [
        makeCompositionEntry("2026-02-10"),
        makePatientEntry("C111111111"),
      ],
    });
    expect(parseFhirEvoBundle(bundle)!.verordnungstyp).toBe("heilmittel");
  });

  it("parses Verbandsmittel bundle via KBV_PR_MIO_Verbandsmittel profile", () => {
    const bundle = makeBundle({
      meta: {
        profile: [
          "https://fhir.kbv.de/StructureDefinition/KBV_PR_MIO_Verbandsmittel|1.0",
        ],
      },
      entry: [
        makeCompositionEntry("2026-04-20"),
        makePatientEntry("D222222222"),
      ],
    });
    expect(parseFhirEvoBundle(bundle)!.verordnungstyp).toBe("verbandsmittel");
  });

  it("refines generic ERP bundle type via Composition.category", () => {
    const bundle = makeBundle({
      meta: {
        profile: [
          "https://fhir.kbv.de/StructureDefinition/KBV_PR_ERP_Bundle|1.0",
        ],
      },
      entry: [
        makeCompositionEntry("2026-05-01", "heilmittel"),
        makePatientEntry("E333333333"),
      ],
    });
    expect(parseFhirEvoBundle(bundle)!.verordnungstyp).toBe("heilmittel");
  });

  it("defaults to hilfsmittel for generic ERP bundle with unknown category", () => {
    const bundle = makeBundle({
      meta: {
        profile: [
          "https://fhir.kbv.de/StructureDefinition/KBV_PR_ERP_Bundle|1.0",
        ],
      },
      entry: [
        makeCompositionEntry("2026-05-01"),
        makePatientEntry("F444444444"),
      ],
    });
    expect(parseFhirEvoBundle(bundle)!.verordnungstyp).toBe("hilfsmittel");
  });

  it("extracts gueltigBis from ServiceRequest.occurrencePeriod", () => {
    const bundle = makeBundle({
      meta: {
        profile: ["https://fhir.kbv.de/StructureDefinition/KBV_PR_MIO_HM|1.0"],
      },
      entry: [
        makeCompositionEntry("2026-03-01"),
        makePatientEntry("G555555555"),
        {
          resource: {
            resourceType: "ServiceRequest",
            occurrencePeriod: { end: "2026-06-30" },
          },
        },
      ],
    });
    const result = parseFhirEvoBundle(bundle);
    expect(result!.gueltigBis).toBeInstanceOf(Date);
    expect(result!.gueltigBis!.getFullYear()).toBe(2026);
    expect(result!.gueltigBis!.getMonth()).toBe(5); // June = 5 (0-indexed)
  });

  it("extracts gueltigBis from Composition.extension validityPeriod", () => {
    const bundle = makeBundle({
      meta: {
        profile: ["https://fhir.kbv.de/StructureDefinition/KBV_PR_MIO_HM|1.0"],
      },
      entry: [
        {
          resource: {
            resourceType: "Composition",
            date: "2026-01-01",
            extension: [
              {
                url: "https://fhir.kbv.de/StructureDefinition/KBV_EX_ERP_validityPeriod",
                valuePeriod: { end: "2026-03-31" },
              },
            ],
          },
        },
        makePatientEntry("H666666666"),
      ],
    });
    const result = parseFhirEvoBundle(bundle);
    expect(result!.gueltigBis).toBeInstanceOf(Date);
    expect(result!.gueltigBis!.getMonth()).toBe(2); // March = 2
  });

  it("extracts KVNR via PKV identifier type", () => {
    const bundle = makeBundle({
      meta: {
        profile: ["https://fhir.kbv.de/StructureDefinition/KBV_PR_MIO_HM|1.0"],
      },
      entry: [
        {
          resource: {
            resourceType: "Patient",
            identifier: [
              {
                type: { coding: [{ code: "PKV" }] },
                system: "http://fhir.de/sid/pkv/kvid-10",
                value: "P123456789",
              },
            ],
          },
        },
      ],
    });
    expect(parseFhirEvoBundle(bundle)!.versichertenNummer).toBe("P123456789");
  });

  it("extracts KVNR via regex fallback (A + 9 digits)", () => {
    const bundle = makeBundle({
      meta: {
        profile: ["https://fhir.kbv.de/StructureDefinition/KBV_PR_MIO_HM|1.0"],
      },
      entry: [
        {
          resource: {
            resourceType: "Patient",
            identifier: [{ value: "Z999999999" }],
          },
        },
      ],
    });
    expect(parseFhirEvoBundle(bundle)!.versichertenNummer).toBe("Z999999999");
  });

  it("assembles arztName from given + family when text is absent", () => {
    const bundle = makeBundle({
      meta: {
        profile: ["https://fhir.kbv.de/StructureDefinition/KBV_PR_MIO_HM|1.0"],
      },
      entry: [
        makeCompositionEntry("2026-05-01"),
        makePatientEntry("A123456789"),
        {
          resource: {
            resourceType: "Practitioner",
            identifier: [
              { type: { coding: [{ code: "LANR" }] }, value: "111111111" },
            ],
            name: [{ given: ["Hans", "Georg"], family: "Schmidt" }],
          },
        },
      ],
    });
    expect(parseFhirEvoBundle(bundle)!.arztName).toBe("Hans Georg Schmidt");
  });

  it("falls back to ausstelldatum from MedicationRequest.authoredOn", () => {
    const bundle = makeBundle({
      meta: {
        profile: ["https://fhir.kbv.de/StructureDefinition/KBV_PR_MIO_HM|1.0"],
      },
      entry: [
        {
          resource: {
            resourceType: "MedicationRequest",
            authoredOn: "2026-04-15",
          },
        },
        makePatientEntry("X123456789"),
      ],
    });
    const result = parseFhirEvoBundle(bundle);
    expect(result!.ausstelldatum).toBeInstanceOf(Date);
    expect(result!.ausstelldatum!.getMonth()).toBe(3); // April = 3
  });

  it("returns nulls gracefully when entries are sparse", () => {
    const bundle = {
      resourceType: "Bundle",
      id: "sparse",
      meta: {
        profile: ["https://fhir.kbv.de/StructureDefinition/KBV_PR_MIO_HKP|1.0"],
      },
      entry: [],
    };
    const result = parseFhirEvoBundle(bundle);
    expect(result).not.toBeNull();
    expect(result!.versichertenNummer).toBeNull();
    expect(result!.arztLanr).toBeNull();
    expect(result!.ausstelldatum).toBeNull();
    expect(result!.gueltigBis).toBeNull();
  });
});

describe("parseFhirAttachment", () => {
  const sampleBundle = {
    resourceType: "Bundle",
    id: "attach-test",
    meta: {
      profile: ["https://fhir.kbv.de/StructureDefinition/KBV_PR_MIO_HM|1.0"],
    },
    entry: [makePatientEntry("A123456789")],
  };

  it("parses raw JSON string with application/fhir+json mime type", () => {
    const result = parseFhirAttachment(
      JSON.stringify(sampleBundle),
      "application/fhir+json",
    );
    expect(result).not.toBeNull();
    expect(result!.versichertenNummer).toBe("A123456789");
  });

  it("parses base64-encoded JSON attachment", () => {
    const base64 = Buffer.from(JSON.stringify(sampleBundle)).toString("base64");
    const result = parseFhirAttachment(base64, "application/octet-stream");
    expect(result).not.toBeNull();
    expect(result!.versichertenNummer).toBe("A123456789");
  });

  it("returns null for malformed JSON", () => {
    expect(
      parseFhirAttachment("not-json-at-all", "application/json"),
    ).toBeNull();
  });

  it("returns null for valid JSON that is not a Bundle", () => {
    const nonBundle = JSON.stringify({ resourceType: "Patient", id: "p1" });
    expect(parseFhirAttachment(nonBundle, "application/json")).toBeNull();
  });

  // Documents that XML FHIR is not parseable — callers must check mimeType first
  // and emit a structured warning rather than silently discarding.
  it("returns null for XML FHIR content regardless of mime type", () => {
    const xmlFhir = `<?xml version="1.0"?><Bundle xmlns="http://hl7.org/fhir"><id value="xml-bundle"/></Bundle>`;
    expect(parseFhirAttachment(xmlFhir, "application/fhir+xml")).toBeNull();
    expect(parseFhirAttachment(xmlFhir, "text/xml")).toBeNull();
    expect(parseFhirAttachment(xmlFhir, "application/xml")).toBeNull();
  });
});
