/**
 * Unit Tests: Qualifikations-Code-Mapping & SSoT Integrity (GRAAAAAA-15279)
 *
 * Validates that:
 * 1. The Single Source of Truth produces valid, consistent catalog codes.
 * 2. 'pflegehilfskraft' resolves strictly to 'PH LG1', NEVER bare 'PH'.
 * 3. Every mapped code exists in QUALIFIKATIONSKATALOG_NRW.
 * 4. Colors and display configurations match the canonical catalog.
 */

import { describe, it, expect } from "vitest";
import {
  QUALIFIKATIONSKATALOG_NRW,
  VALID_CATALOG_CODES,
  isValidCatalogCode,
  LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE,
  resolveToCatalogCode,
  CATALOG_PILL_COLORS,
  SHORT_DISPLAY_CODES,
  pillDisplayCode,
} from "@orai/db";
import { resolvePrimaryQualShortcode } from "../qualification-shortcode.js";

describe("Qualifikations-Code SSoT & Mapping (GRAAAAAA-15279)", () => {
  it("should have at least 10 entries in canonical NRW catalog", () => {
    expect(QUALIFIKATIONSKATALOG_NRW.length).toBeGreaterThanOrEqual(10);
  });

  it("should NOT contain bare 'PH' in valid catalog codes", () => {
    expect(VALID_CATALOG_CODES).not.toContain("PH");
    expect(isValidCatalogCode("PH")).toBe(false);
  });

  it("should contain both 'PH LG1' and 'PH LG2' in catalog codes", () => {
    expect(VALID_CATALOG_CODES).toContain("PH LG1");
    expect(VALID_CATALOG_CODES).toContain("PH LG2");
    expect(isValidCatalogCode("PH LG1")).toBe(true);
    expect(isValidCatalogCode("PH LG2")).toBe(true);
  });

  describe("Legacy mapping (LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE)", () => {
    it("should map 'pflegehilfskraft' to 'PH LG1' (NEVER bare 'PH')", () => {
      expect(LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE.pflegehilfskraft).toBe("PH LG1");
      expect(LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE.pflegehilfskraft).not.toBe("PH");
    });

    it("should map all legacy enum values to valid catalog codes", () => {
      for (const [legacyKey, targetCode] of Object.entries(LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE)) {
        expect(isValidCatalogCode(targetCode)).toBe(true);
      }
    });

    it("should map 'pflegefachkraft' to 'PFK'", () => {
      expect(LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE.pflegefachkraft).toBe("PFK");
    });

    it("should map 'sonstige' to 'KEINE'", () => {
      expect(LEGACY_PRIMARY_QUAL_TO_CATALOG_CODE.sonstige).toBe("KEINE");
    });
  });

  describe("resolvePrimaryQualShortcode & resolveToCatalogCode", () => {
    it("should resolve legacy pflegehilfskraft to 'PH LG1'", () => {
      expect(resolvePrimaryQualShortcode("pflegehilfskraft")).toBe("PH LG1");
      expect(resolveToCatalogCode("pflegehilfskraft")).toBe("PH LG1");
    });

    it("should resolve already-valid catalog codes as-is", () => {
      for (const code of VALID_CATALOG_CODES) {
        expect(resolvePrimaryQualShortcode(code)).toBe(code);
        expect(resolveToCatalogCode(code)).toBe(code);
      }
    });

    it("should normalize bare 'PH' to 'PH LG1' for compatibility", () => {
      expect(resolvePrimaryQualShortcode("PH")).toBe("PH LG1");
      expect(resolveToCatalogCode("PH")).toBe("PH LG1");
    });

    it("should normalize 'FSJ/BJD' alias to 'FSJ-BJD'", () => {
      expect(resolvePrimaryQualShortcode("FSJ/BJD")).toBe("FSJ-BJD");
      expect(resolveToCatalogCode("FSJ/BJD")).toBe("FSJ-BJD");
    });

    it("should return null for undefined, null, or empty string", () => {
      expect(resolvePrimaryQualShortcode(undefined)).toBeNull();
      expect(resolvePrimaryQualShortcode(null)).toBeNull();
      expect(resolvePrimaryQualShortcode("")).toBeNull();
      expect(resolvePrimaryQualShortcode("   ")).toBeNull();
    });

    it("should return null for completely unknown qualification strings", () => {
      expect(resolvePrimaryQualShortcode("astronaut")).toBeNull();
      expect(resolvePrimaryQualShortcode("UNKNOWN_CODE")).toBeNull();
    });
  });

  describe("Pill Colors & Display Codes", () => {
    it("should provide colors for all valid catalog codes", () => {
      for (const code of VALID_CATALOG_CODES) {
        const color = CATALOG_PILL_COLORS[code];
        expect(color).toBeDefined();
        expect(color.textColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
        expect(color.bgTint).toMatch(/^rgba\(/);
        expect(color.langform).toBeTruthy();
      }
    });

    it("should map PH LG1 and PH LG2 to 'PH LG1/2' display code", () => {
      expect(pillDisplayCode("PH LG1")).toBe("PH LG1/2");
      expect(pillDisplayCode("PH LG2")).toBe("PH LG1/2");
    });

    it("should map PFA LG3 and MFA LG3 to 'LG3' display code", () => {
      expect(pillDisplayCode("PFA LG3")).toBe("LG3");
      expect(pillDisplayCode("MFA LG3")).toBe("LG3");
    });

    it("should return code as-is for codes without abbreviation", () => {
      expect(pillDisplayCode("PFK")).toBe("PFK");
      expect(pillDisplayCode("PPFK")).toBe("PPFK");
      expect(pillDisplayCode("HWK")).toBe("HWK");
    });
  });
});
