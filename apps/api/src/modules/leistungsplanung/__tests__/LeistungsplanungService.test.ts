import { describe, it, expect, vi, beforeEach } from "vitest";

// ── Schema validation tests (no DB required) ─────────────────────────────────

import {
  CreateCarePlanSchema,
  UpdateCarePlanSchema,
  ApprovePlanSchema,
  RevokePlanSchema,
  CreateCarePlanItemSchema,
} from "../schemas/care-plan.schema.js";

describe("CreateCarePlanSchema", () => {
  it("accepts valid input", () => {
    const result = CreateCarePlanSchema.safeParse({
      patientId: "550e8400-e29b-41d4-a716-446655440000",
      sisId: "550e8400-e29b-41d4-a716-446655440001",
      validFrom: "2025-04-01",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing patientId", () => {
    const result = CreateCarePlanSchema.safeParse({
      sisId: "550e8400-e29b-41d4-a716-446655440001",
      validFrom: "2025-04-01",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid date format", () => {
    const result = CreateCarePlanSchema.safeParse({
      patientId: "550e8400-e29b-41d4-a716-446655440000",
      sisId: "550e8400-e29b-41d4-a716-446655440001",
      validFrom: "01.04.2025",
    });
    expect(result.success).toBe(false);
  });
});

describe("ApprovePlanSchema", () => {
  it("accepts empty body (note is optional)", () => {
    expect(ApprovePlanSchema.safeParse({}).success).toBe(true);
  });

  it("accepts freigabeNote", () => {
    expect(
      ApprovePlanSchema.safeParse({ freigabeNote: "Geprüft und freigegeben" })
        .success,
    ).toBe(true);
  });
});

describe("RevokePlanSchema", () => {
  it("requires reason", () => {
    expect(RevokePlanSchema.safeParse({}).success).toBe(false);
    expect(
      RevokePlanSchema.safeParse({ reason: "Änderungen notwendig" }).success,
    ).toBe(true);
  });
});

describe("CreateCarePlanItemSchema", () => {
  it("accepts full interval planning item", () => {
    const result = CreateCarePlanItemSchema.safeParse({
      description: "Körperpflege",
      wochentage: [1, 3, 5],
      zeitfensterVon: "08:00",
      zeitfensterBis: "10:00",
      frequenzArt: "weekly",
      frequenzWert: 3,
      sgbType: "XI",
      budgetArt: "sachleistung",
    });
    expect(result.success).toBe(true);
    expect(result.data?.wochentage).toEqual([1, 3, 5]);
  });

  it("rejects invalid sgbType", () => {
    const result = CreateCarePlanItemSchema.safeParse({
      description: "Test",
      sgbType: "XII",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid frequenzArt", () => {
    const result = CreateCarePlanItemSchema.safeParse({
      description: "Test",
      frequenzArt: "biweekly",
    });
    expect(result.success).toBe(false);
  });

  it("rejects wochentag out of range", () => {
    const result = CreateCarePlanItemSchema.safeParse({
      description: "Test",
      wochentage: [0, 8],
    });
    expect(result.success).toBe(false);
  });

  it("defaults sortOrder to 0", () => {
    const result = CreateCarePlanItemSchema.safeParse({ description: "Test" });
    expect(result.success).toBe(true);
    expect(result.data?.sortOrder).toBe(0);
  });
});
