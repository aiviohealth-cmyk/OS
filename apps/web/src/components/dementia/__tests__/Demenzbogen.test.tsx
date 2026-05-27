import { describe, it, expect } from "vitest";
import { MOOD_STATUS_OPTIONS } from "@/types/dementia";

describe("Dementia Types", () => {
  it("should have correct mood status options", () => {
    expect(MOOD_STATUS_OPTIONS).toHaveLength(8);
    expect(MOOD_STATUS_OPTIONS.map((m) => m.code)).toEqual([
      "happy",
      "calm",
      "sad",
      "anxious",
      "angry",
      "tired",
      "agitated",
      "confused",
    ]);
  });

  it("should have unique IDs for mood statuses", () => {
    const ids = MOOD_STATUS_OPTIONS.map((m) => m.id);
    const uniqueIds = [...new Set(ids)];
    expect(ids).toHaveLength(uniqueIds.length);
  });
});
