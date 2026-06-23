import { describe, expect, it } from "vitest";
import { buildSalutationLine, getSalutationConfig } from "../services/letter-salutation.js";

describe("Letter Salutation", () => {
  describe("getSalutationConfig", () => {
    it("should return correct config for herr", () => {
      const config = getSalutationConfig("herr");
      expect(config.greeting).toBe("Sehr geehrter Herr");
      expect(config.titlePrefix).toBe("Herr");
    });

    it("should return correct config for frau", () => {
      const config = getSalutationConfig("frau");
      expect(config.greeting).toBe("Sehr geehrte Frau");
      expect(config.titlePrefix).toBe("Frau");
    });

    it("should return correct config for divers", () => {
      const config = getSalutationConfig("divers");
      expect(config.greeting).toBe("Guten Tag");
      expect(config.titlePrefix).toBe("");
    });

    it("should return correct config for keine_angabe", () => {
      const config = getSalutationConfig("keine_angabe");
      expect(config.greeting).toBe("Guten Tag");
      expect(config.titlePrefix).toBe("");
    });

    it("should return default config for null", () => {
      const config = getSalutationConfig(null);
      expect(config.greeting).toBe("Guten Tag");
      expect(config.titlePrefix).toBe("");
    });

    it("should return default config for undefined", () => {
      const config = getSalutationConfig(undefined);
      expect(config.greeting).toBe("Guten Tag");
      expect(config.titlePrefix).toBe("");
    });
  });

  describe("buildSalutationLine", () => {
    it("should build correct salutation for herr", () => {
      const result = buildSalutationLine("herr", "Max", "Müller");
      expect(result).toBe("Sehr geehrter Herr Müller,");
    });

    it("should build correct salutation for frau", () => {
      const result = buildSalutationLine("frau", "Erika", "Mustermann");
      expect(result).toBe("Sehr geehrte Frau Mustermann,");
    });

    it("should build correct salutation for divers with first and last name", () => {
      const result = buildSalutationLine("divers", "Alex", "Schmidt");
      expect(result).toBe("Guten Tag Alex Schmidt,");
    });

    it("should build correct salutation for keine_angabe with first and last name", () => {
      const result = buildSalutationLine("keine_angabe", "John", "Doe");
      expect(result).toBe("Guten Tag John Doe,");
    });

    it("should build correct salutation for null with first and last name", () => {
      const result = buildSalutationLine(null, "Jane", "Smith");
      expect(result).toBe("Guten Tag Jane Smith,");
    });

    it("should build correct salutation for undefined with first and last name", () => {
      const result = buildSalutationLine(undefined, "Jane", "Smith");
      expect(result).toBe("Guten Tag Jane Smith,");
    });
  });
});
