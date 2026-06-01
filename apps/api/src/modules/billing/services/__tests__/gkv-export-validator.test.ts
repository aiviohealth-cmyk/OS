import { describe, test, expect, vi, beforeEach } from "vitest";

const { mockWhere, mockFrom, mockSelect } = vi.hoisted(() => {
  const mockWhere = vi.fn();
  const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
  const mockSelect = vi.fn().mockReturnValue({ from: mockFrom });
  return { mockWhere, mockFrom, mockSelect };
});

vi.mock("@aivio/db", () => ({
  db: { select: mockSelect },
  patients: {
    id: "id",
    firstName: "firstName",
    lastName: "lastName",
    gender: "gender",
    salutation: "salutation",
    tenantId: "tenantId",
  },
  staff: {
    id: "id",
    firstName: "firstName",
    lastName: "lastName",
    gender: "gender",
    salutation: "salutation",
    tenantId: "tenantId",
  },
  eq: vi.fn(),
  and: vi.fn(),
  isNull: vi.fn(),
}));

vi.mock("drizzle-orm", () => ({
  eq: vi.fn(),
  and: vi.fn(),
  isNull: vi.fn(),
}));

import { gkvExportValidator } from "../gkv-export-validator.js";

describe("GkvExportValidator", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSelect.mockReturnValue({ from: mockFrom });
    mockFrom.mockReturnValue({ where: mockWhere });
  });

  describe("validatePatients", () => {
    test("should return error when patient has null gender", async () => {
      mockWhere.mockResolvedValue([
        {
          id: "1",
          firstName: "Max",
          lastName: "Mustermann",
          gender: null,
          salutation: "keine_angabe",
        },
      ]);

      const result = await gkvExportValidator.validatePatients("test-tenant", ["1"]);

      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].message).toContain(
        "Geschlecht für Max Mustermann fehlt (Pflichtfeld GKV §284 SGB V)"
      );
    });

    test("should not return error when patient has gender", async () => {
      mockWhere.mockResolvedValue([
        { id: "1", firstName: "Max", lastName: "Mustermann", gender: "male", salutation: "herr" },
      ]);

      const result = await gkvExportValidator.validatePatients("test-tenant", ["1"]);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test("should not return error for multiple patients with gender", async () => {
      mockWhere.mockResolvedValue([
        { id: "1", firstName: "Max", lastName: "Mustermann", gender: "male", salutation: "herr" },
        {
          id: "2",
          firstName: "Erika",
          lastName: "Musterfrau",
          gender: "female",
          salutation: "frau",
        },
      ]);

      const result = await gkvExportValidator.validatePatients("test-tenant", ["1", "2"]);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });
});
