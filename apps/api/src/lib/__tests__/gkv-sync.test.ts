/**
 * GKV Sync Tests
 */

import { describe, it, expect } from "vitest";
import {
  getGkvList,
  getGkvByIkNummer,
  getGkvByType,
  validateIkNummer,
  getGkvStats,
} from "@orai/db/gkvData";

describe("GKV Data", () => {
  it("should have GKV list", () => {
    const list = getGkvList();
    expect(list).toBeDefined();
    expect(list.length).toBeGreaterThan(0);
  });

  it("should have valid IK numbers", () => {
    const list = getGkvList();
    for (const gkv of list) {
      expect(gkv.ikNummer).toBeDefined();
      expect(gkv.ikNummer).toMatch(/^\d{9}$/);
    }
  });

  it("should find GKV by IK number", () => {
    const gkv = getGkvByIkNummer("101575519");
    expect(gkv).toBeDefined();
    expect(gkv?.name).toContain("Techniker");
  });

  it("should filter by type", () => {
    const aoks = getGkvByType("AOK");
    expect(aoks).toBeDefined();
    expect(aoks.length).toBeGreaterThan(0);

    for (const gkv of aoks) {
      expect(gkv.type).toBe("AOK");
    }
  });

  it("should validate IK numbers", () => {
    expect(validateIkNummer("123456789")).toBe(true);
    expect(validateIkNummer("101210006")).toBe(true);
    expect(validateIkNummer("12345678")).toBe(false); // zu kurz
    expect(validateIkNummer("1234567890")).toBe(false); // zu lang
    expect(validateIkNummer("abcdefghi")).toBe(false); // keine Zahlen
  });

  it("should provide statistics", () => {
    const stats = getGkvStats();
    expect(stats.total).toBeGreaterThan(0);
    expect(stats.byType).toBeDefined();
    expect(stats.withIkNummer).toBe(stats.total);
  });
});
