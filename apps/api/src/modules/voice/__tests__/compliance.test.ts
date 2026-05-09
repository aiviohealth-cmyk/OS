import { describe, it, expect } from "vitest";
import { ComplianceValidator } from "../services/compliance.js";
import type { StructuredDocument } from "../schemas/index.js";

const CAREGIVER_ID = "a1b2c3d4-0000-0000-0000-000000000001";
const PATIENT_ID = "a1b2c3d4-0000-0000-0000-000000000002";

describe("ComplianceValidator", () => {
  const validator = new ComplianceValidator();

  describe("RULE 1 — Leistungskomplex required", () => {
    it("fails when no LK provided", () => {
      const doc: StructuredDocument = { leistungskomplexe: [] };
      const result = validator.validate(doc, CAREGIVER_ID, PATIENT_ID);
      expect(result.valid).toBe(false);
      expect(result.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: "leistungskomplexe",
            severity: "required",
          }),
        ]),
      );
    });

    it("passes with at least one LK", () => {
      const doc: StructuredDocument = {
        leistungskomplexe: ["LK 1"],
        dauer_minuten: 30,
      };
      const result = validator.validate(doc, CAREGIVER_ID, PATIENT_ID);
      const lkErrors = result.errors.filter(
        (e) => e.field === "leistungskomplexe",
      );
      expect(lkErrors).toHaveLength(0);
    });
  });

  describe("RULE 2 — Duration plausibility", () => {
    it("fails for duration < 5 minutes", () => {
      const doc: StructuredDocument = {
        leistungskomplexe: ["LK 1"],
        dauer_minuten: 3,
      };
      const result = validator.validate(doc, CAREGIVER_ID, PATIENT_ID);
      expect(result.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: "dauer_minuten",
            severity: "required",
          }),
        ]),
      );
    });

    it("fails for duration > 240 minutes", () => {
      const doc: StructuredDocument = {
        leistungskomplexe: ["LK 1"],
        dauer_minuten: 300,
      };
      const result = validator.validate(doc, CAREGIVER_ID, PATIENT_ID);
      expect(result.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: "dauer_minuten" }),
        ]),
      );
    });

    it("passes for duration in range [5, 240]", () => {
      const doc: StructuredDocument = {
        leistungskomplexe: ["LK 1"],
        dauer_minuten: 35,
      };
      const result = validator.validate(doc, CAREGIVER_ID, PATIENT_ID);
      const durationErrors = result.errors.filter(
        (e) => e.field === "dauer_minuten",
      );
      expect(durationErrors).toHaveLength(0);
    });
  });

  describe("RULE 5 — Medikamentengabe required for LK10/LK12", () => {
    it("fails when LK 10 present without medication doc", () => {
      const doc: StructuredDocument = {
        leistungskomplexe: ["LK 10"],
        dauer_minuten: 20,
        medikamentengabe: [],
      };
      const result = validator.validate(doc, CAREGIVER_ID, PATIENT_ID);
      expect(result.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: "medikamentengabe",
            severity: "required",
          }),
        ]),
      );
    });

    it("passes when LK 10 and medication documented", () => {
      const doc: StructuredDocument = {
        leistungskomplexe: ["LK 10"],
        dauer_minuten: 20,
        medikamentengabe: [
          { name: "Metformin", dosis: "500mg", route: "oral" },
        ],
      };
      const result = validator.validate(doc, CAREGIVER_ID, PATIENT_ID);
      const medErrors = result.errors.filter(
        (e) => e.field === "medikamentengabe",
      );
      expect(medErrors).toHaveLength(0);
    });

    it("does not require medication for LK 1", () => {
      const doc: StructuredDocument = {
        leistungskomplexe: ["LK 1"],
        dauer_minuten: 30,
      };
      const result = validator.validate(doc, CAREGIVER_ID, PATIENT_ID);
      const medErrors = result.errors.filter(
        (e) => e.field === "medikamentengabe",
      );
      expect(medErrors).toHaveLength(0);
    });
  });

  describe("RULE 6 — Vitalzeichen warnings", () => {
    it("warns when Temperatur not documented", () => {
      const doc: StructuredDocument = {
        leistungskomplexe: ["LK 1"],
        dauer_minuten: 30,
        vitalzeichen: { blutdruck: "120/80" },
      };
      const result = validator.validate(doc, CAREGIVER_ID, PATIENT_ID);
      expect(result.warnings).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: "vitalzeichen.temperatur",
            severity: "warning",
          }),
        ]),
      );
    });

    it("no temperatur warning when Temperatur documented", () => {
      const doc: StructuredDocument = {
        leistungskomplexe: ["LK 1"],
        dauer_minuten: 30,
        vitalzeichen: { blutdruck: "120/80", temperatur: 36.8 },
      };
      const result = validator.validate(doc, CAREGIVER_ID, PATIENT_ID);
      const tempWarnings = result.warnings.filter(
        (w) => w.field === "vitalzeichen.temperatur",
      );
      expect(tempWarnings).toHaveLength(0);
    });
  });

  describe("full valid document", () => {
    it("returns valid=true with no errors for complete documentation", () => {
      const doc: StructuredDocument = {
        leistungskomplexe: ["LK 1", "LK 3"],
        dauer_minuten: 35,
        vitalzeichen: { blutdruck: "120/80", puls: 72, temperatur: 36.8 },
        besonderheiten: "Patient stabil, keine Auffälligkeiten",
      };
      const result = validator.validate(doc, CAREGIVER_ID, PATIENT_ID);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });
});
