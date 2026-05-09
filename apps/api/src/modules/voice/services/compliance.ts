// SGB XI NRW compliance validator for voice-generated documentation
// Rules from: Phase 1 spec + NRW Vergütungsvereinbarung §5 SGB XI

import type { StructuredDocument, ComplianceError } from "../schemas/index.js";

interface ValidationResult {
  valid: boolean;
  errors: ComplianceError[];
  warnings: ComplianceError[];
}

// LKs that mandate explicit Medikamentengabe documentation
const MEDICATION_REQUIRED_LKS = new Set(["LK10", "LK12", "LK 10", "LK 12"]);

export class ComplianceValidator {
  validate(
    doc: StructuredDocument,
    caregiverId: string,
    patientId: string,
  ): ValidationResult {
    const errors: ComplianceError[] = [];
    const warnings: ComplianceError[] = [];

    // RULE 1: Min. 1 Leistungskomplex must be present
    if (!doc.leistungskomplexe || doc.leistungskomplexe.length === 0) {
      errors.push({
        field: "leistungskomplexe",
        severity: "required",
        message: "Kein Leistungskomplex erkannt",
        suggestion:
          "Bitte Leistung explizit nennen, z.B. 'Grundpflege LK 1' oder 'Behandlungspflege'",
      });
    }

    // RULE 2: Visit duration must be plausible (5–240 min)
    if (doc.dauer_minuten !== undefined) {
      if (doc.dauer_minuten < 5 || doc.dauer_minuten > 240) {
        errors.push({
          field: "dauer_minuten",
          severity: "required",
          message: `Besuchsdauer ${doc.dauer_minuten} Minuten nicht plausibel (Erwartung: 5–240 Min.)`,
          suggestion: "Bitte Besuchsdauer korrekt nennen",
        });
      }
    }

    // RULE 3: Caregiver must be assigned
    if (!caregiverId) {
      errors.push({
        field: "caregiverId",
        severity: "required",
        message: "Pflegekraft-Zuordnung fehlt",
        suggestion: "Bitte als eingeloggter Staff auslösen",
      });
    }

    // RULE 4: Patient must be assigned
    if (!patientId) {
      errors.push({
        field: "patientId",
        severity: "required",
        message: "Patienten-Zuordnung fehlt",
      });
    }

    // RULE 5: Medikamentengabe required for LK10/LK12
    const hasLkMed = doc.leistungskomplexe?.some((lk) =>
      MEDICATION_REQUIRED_LKS.has(lk.trim()),
    );
    if (hasLkMed) {
      const hasMedDoc = doc.medikamentengabe && doc.medikamentengabe.length > 0;
      if (!hasMedDoc) {
        errors.push({
          field: "medikamentengabe",
          severity: "required",
          message: "Medikamentengabe bei LK 10/12 muss dokumentiert sein",
          suggestion:
            "Bitte Medikamentenname, Dosis und Verabreichungsweg nennen",
        });
      }
    }

    // RULE 6: Vitalzeichen completeness (warning)
    if (!doc.vitalzeichen?.["temperatur"]) {
      warnings.push({
        field: "vitalzeichen.temperatur",
        severity: "warning",
        message: "Temperatur nicht dokumentiert",
        suggestion: "Bitte Temperatur nachtragen falls gemessen",
      });
    }

    // RULE 7: Dekubitus-Risiko (warning for mobility-related LKs)
    const mobilityLKs = new Set(["LK4", "LK 4", "LK5", "LK 5"]);
    const hasMobility = doc.leistungskomplexe?.some((lk) =>
      mobilityLKs.has(lk.trim()),
    );
    if (
      hasMobility &&
      !doc.besonderheiten?.toLowerCase().includes("dekubitus")
    ) {
      warnings.push({
        field: "besonderheiten",
        severity: "warning",
        message: "Dekubitus-Risiko bei Mobilitäts-LK nicht dokumentiert",
        suggestion: "Bitte Dekubitus-Risikostatus in Besonderheiten erwähnen",
      });
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }
}
