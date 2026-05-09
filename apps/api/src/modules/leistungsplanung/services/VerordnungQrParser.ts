import type { ParsedVerordnung } from "../schemas/verordnung.schema.js";

export interface DataMismatch {
  field: "vorname" | "nachname" | "geburtsdatum" | "versichertennummer";
  qrValue: string;
  currentValue: string;
}

export class VerordnungQrParser {
  parse(qrPayload: string): ParsedVerordnung {
    const trimmed = qrPayload.trim();

    if (this.isFhirBundle(trimmed)) {
      return this.parseFhirBundle(trimmed);
    }

    if (this.isBm8DataMatrix(trimmed)) {
      return this.parseBm8DataMatrix(trimmed);
    }

    return this.parsePlaintext(trimmed);
  }

  compareWithPatient(
    parsed: ParsedVerordnung,
    patient: {
      firstName: string;
      lastName: string;
      dateOfBirth: string;
      versichertenNummer?: string | null;
    },
  ): DataMismatch[] {
    const mismatches: DataMismatch[] = [];

    if (
      parsed.patientVorname &&
      parsed.patientVorname.toLowerCase() !== patient.firstName.toLowerCase()
    ) {
      mismatches.push({
        field: "vorname",
        qrValue: parsed.patientVorname,
        currentValue: patient.firstName,
      });
    }

    if (
      parsed.patientNachname &&
      parsed.patientNachname.toLowerCase() !== patient.lastName.toLowerCase()
    ) {
      mismatches.push({
        field: "nachname",
        qrValue: parsed.patientNachname,
        currentValue: patient.lastName,
      });
    }

    if (
      parsed.patientGeburtsdatum &&
      parsed.patientGeburtsdatum !== patient.dateOfBirth
    ) {
      mismatches.push({
        field: "geburtsdatum",
        qrValue: parsed.patientGeburtsdatum,
        currentValue: patient.dateOfBirth,
      });
    }

    if (
      parsed.patientVersichertennummer &&
      patient.versichertenNummer &&
      parsed.patientVersichertennummer !== patient.versichertenNummer
    ) {
      mismatches.push({
        field: "versichertennummer",
        qrValue: parsed.patientVersichertennummer,
        currentValue: patient.versichertenNummer,
      });
    }

    return mismatches;
  }

  private isFhirBundle(payload: string): boolean {
    try {
      const obj = JSON.parse(payload);
      return (
        typeof obj === "object" &&
        obj !== null &&
        (obj.resourceType === "Bundle" ||
          obj.resourceType === "MedicationRequest" ||
          obj.resourceType === "ServiceRequest")
      );
    } catch {
      // XML FHIR
      return payload.startsWith("<Bundle") || payload.startsWith("<?xml");
    }
  }

  private isBm8DataMatrix(payload: string): boolean {
    // BM8 DataMatrix: typically starts with a known prefix or has pipe-delimited fields
    return (
      payload.startsWith("BM8|") ||
      payload.startsWith("0701") ||
      /^\d{9}\|\d/.test(payload)
    );
  }

  private parseFhirBundle(payload: string): ParsedVerordnung {
    try {
      const bundle = JSON.parse(payload);
      const entries: any[] = bundle.entry ?? [];

      let patientResource: any = null;
      let serviceRequest: any = null;
      let practitioner: any = null;

      for (const entry of entries) {
        const r = entry.resource ?? entry;
        if (r.resourceType === "Patient") patientResource = r;
        if (
          r.resourceType === "ServiceRequest" ||
          r.resourceType === "MedicationRequest"
        ) {
          serviceRequest = r;
        }
        if (r.resourceType === "Practitioner") practitioner = r;
        // Handle top-level resource (not bundle)
        if (!serviceRequest && bundle.resourceType === "ServiceRequest") {
          serviceRequest = bundle;
        }
        if (!serviceRequest && bundle.resourceType === "MedicationRequest") {
          serviceRequest = bundle;
        }
      }

      if (!serviceRequest && bundle.resourceType !== "Bundle") {
        serviceRequest = bundle;
      }

      const name = patientResource?.name?.[0];
      const authoredOn: string =
        serviceRequest?.authoredOn ?? new Date().toISOString().split("T")[0]!;

      const icdCodes: string[] = [];
      for (const reason of serviceRequest?.reasonCode ?? []) {
        for (const coding of reason.coding ?? []) {
          if (
            coding.system?.includes("icd") ||
            coding.code?.match(/^[A-Z]\d/)
          ) {
            icdCodes.push(coding.code);
          }
        }
      }

      const lanr = practitioner?.identifier?.find(
        (i: any) =>
          i.system?.includes("lanr") || i.type?.coding?.[0]?.code === "LANR",
      )?.value;

      return {
        verordnungArt: "HKP",
        ausstellungsDatum: authoredOn,
        arztLanr: lanr,
        arztName: practitioner?.name?.[0]
          ? `${practitioner.name[0].family ?? ""} ${(practitioner.name[0].given ?? []).join(" ")}`.trim()
          : undefined,
        diagnoseIcd: icdCodes,
        leistungen: [],
        patientVorname: name?.given?.[0],
        patientNachname: name?.family,
        patientGeburtsdatum: patientResource?.birthDate,
        patientVersichertennummer: patientResource?.identifier?.find(
          (i: any) =>
            i.system?.includes("versichertenNummer") ||
            i.type?.coding?.[0]?.code === "VN",
        )?.value,
        parseFormat: "fhir_r4",
      };
    } catch {
      return this.parsePlaintext(payload);
    }
  }

  private parseBm8DataMatrix(payload: string): ParsedVerordnung {
    // BM8 DataMatrix: pipe-delimited format used on older German Verordnungsformulare
    // Format: BSNR|LANR|Datum|PatNachname|PatVorname|Geburtsdatum|Versichertennr|ICD|...
    const parts = payload.replace(/^BM8\|/, "").split("|");

    const [bsnr, lanr, datum, nachname, vorname, geb, versNr, icd] = parts;

    return {
      verordnungArt: "HKP",
      ausstellungsDatum: this.normalizeDateBm8(datum ?? ""),
      arztBsnr: bsnr,
      arztLanr: lanr,
      diagnoseIcd: icd ? icd.split(";").filter(Boolean) : [],
      leistungen: [],
      patientVorname: vorname,
      patientNachname: nachname,
      patientGeburtsdatum: this.normalizeDateBm8(geb ?? ""),
      patientVersichertennummer: versNr,
      parseFormat: "bm8_datamatrix",
    };
  }

  private parsePlaintext(payload: string): ParsedVerordnung {
    return {
      verordnungArt: "SONSTIGES",
      ausstellungsDatum: new Date().toISOString().split("T")[0]!,
      diagnoseIcd: [],
      leistungen: [],
      parseFormat: "plaintext",
    };
  }

  private normalizeDateBm8(raw: string): string {
    // BM8 dates: DDMMYYYY → YYYY-MM-DD
    if (/^\d{8}$/.test(raw)) {
      return `${raw.slice(4)}-${raw.slice(2, 4)}-${raw.slice(0, 2)}`;
    }
    return raw || new Date().toISOString().split("T")[0]!;
  }
}
