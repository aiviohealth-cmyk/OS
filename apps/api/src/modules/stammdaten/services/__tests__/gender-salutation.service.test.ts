import { describe, expect, it } from "vitest";
import {
  applyPatientAutoDerivation,
  applyStaffAutoDerivation,
  deriveGenderFromSalutation,
  deriveSalutationFromGender,
} from "../gender-salutation.service.js";

describe("gender-salutation.service", () => {
  describe("deriveGenderFromSalutation", () => {
    it("should derive male from herr", () => {
      expect(deriveGenderFromSalutation("herr")).toBe("male");
    });

    it("should derive female from frau", () => {
      expect(deriveGenderFromSalutation("frau")).toBe("female");
    });

    it("should derive other from divers", () => {
      expect(deriveGenderFromSalutation("divers")).toBe("other");
    });

    it("should derive other from keine_angabe", () => {
      expect(deriveGenderFromSalutation("keine_angabe")).toBe("other");
    });

    it("should return undefined for invalid salutation", () => {
      expect(deriveGenderFromSalutation("invalid")).toBeUndefined();
    });

    it("should return undefined for undefined input", () => {
      expect(deriveGenderFromSalutation(undefined)).toBeUndefined();
    });
  });

  describe("deriveSalutationFromGender", () => {
    it("should derive herr from male", () => {
      expect(deriveSalutationFromGender("male")).toBe("herr");
    });

    it("should derive frau from female", () => {
      expect(deriveSalutationFromGender("female")).toBe("frau");
    });

    it("should derive divers from other", () => {
      expect(deriveSalutationFromGender("other")).toBe("divers");
    });

    it("should return undefined for invalid gender", () => {
      expect(deriveSalutationFromGender("invalid")).toBeUndefined();
    });

    it("should return undefined for undefined input", () => {
      expect(deriveSalutationFromGender(undefined)).toBeUndefined();
    });
  });

  describe("applyPatientAutoDerivation", () => {
    it("should derive gender from salutation when gender not provided", () => {
      const input = { firstName: "Test", salutation: "herr" };
      const result = applyPatientAutoDerivation(input);
      expect(result.gender).toBe("male");
      expect(result.salutation).toBe("herr");
    });

    it("should derive salutation from gender when salutation not provided", () => {
      const input = { firstName: "Test", gender: "female" };
      const result = applyPatientAutoDerivation(input);
      expect(result.salutation).toBe("frau");
      expect(result.gender).toBe("female");
    });

    it("should not override when both are provided", () => {
      const input = { firstName: "Test", salutation: "herr", gender: "male" };
      const result = applyPatientAutoDerivation(input);
      expect(result.salutation).toBe("herr");
      expect(result.gender).toBe("male");
    });

    it("should leave both undefined when neither provided", () => {
      const input = { firstName: "Test" };
      const result = applyPatientAutoDerivation(input);
      expect(result.salutation).toBeUndefined();
      expect(result.gender).toBeUndefined();
    });

    it("should derive other for keine_angabe", () => {
      const input = { salutation: "keine_angabe" };
      const result = applyPatientAutoDerivation(input);
      expect(result.gender).toBe("other");
    });

    it("should derive divers for other gender", () => {
      const input = { gender: "other" };
      const result = applyPatientAutoDerivation(input);
      expect(result.salutation).toBe("divers");
    });
  });

  describe("applyStaffAutoDerivation", () => {
    it("should derive gender from salutation when gender not provided", () => {
      const input = { firstName: "Test", salutation: "frau" };
      const result = applyStaffAutoDerivation(input);
      expect(result.gender).toBe("female");
      expect(result.salutation).toBe("frau");
    });

    it("should derive salutation from gender when salutation not provided", () => {
      const input = { firstName: "Test", gender: "male" };
      const result = applyStaffAutoDerivation(input);
      expect(result.salutation).toBe("herr");
      expect(result.gender).toBe("male");
    });

    it("should not override when both are provided", () => {
      const input = { firstName: "Test", salutation: "frau", gender: "female" };
      const result = applyStaffAutoDerivation(input);
      expect(result.salutation).toBe("frau");
      expect(result.gender).toBe("female");
    });

    it("should leave both undefined when neither provided", () => {
      const input = { firstName: "Test" };
      const result = applyStaffAutoDerivation(input);
      expect(result.salutation).toBeUndefined();
      expect(result.gender).toBeUndefined();
    });
  });
});
