import { describe, it, expect } from "vitest";
import { ExpertAssessmentsService } from "../services/expert-assessments.js";

describe("ExpertAssessmentsService.computeScore", () => {
  describe("DEKUBITUS (Braden scale)", () => {
    it("returns HIGH risk for sum ≤ 9 (severe pressure ulcer risk)", () => {
      const data = {
        sensory_perception: 1,
        moisture: 1,
        activity: 1,
        mobility: 1,
        nutrition: 1,
        friction_shear: 1,
      };
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        "DEKUBITUS",
        data,
      );
      expect(score).toBe(6);
      expect(riskLevel).toBe("HIGH");
    });

    it("returns HIGH risk for sum = 12", () => {
      const data = {
        sensory_perception: 2,
        moisture: 2,
        activity: 2,
        mobility: 2,
        nutrition: 2,
        friction_shear: 2,
      };
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        "DEKUBITUS",
        data,
      );
      expect(score).toBe(12);
      expect(riskLevel).toBe("HIGH");
    });

    it("returns MEDIUM risk for sum = 13", () => {
      const data = {
        sensory_perception: 3,
        moisture: 2,
        activity: 2,
        mobility: 2,
        nutrition: 2,
        friction_shear: 2,
      };
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        "DEKUBITUS",
        data,
      );
      expect(score).toBe(13);
      expect(riskLevel).toBe("MEDIUM");
    });

    it("returns MEDIUM risk for sum = 18", () => {
      const data = {
        sensory_perception: 3,
        moisture: 3,
        activity: 3,
        mobility: 3,
        nutrition: 3,
        friction_shear: 3,
      };
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        "DEKUBITUS",
        data,
      );
      expect(score).toBe(18);
      expect(riskLevel).toBe("MEDIUM");
    });

    it("returns LOW risk for sum = 19", () => {
      const data = {
        sensory_perception: 4,
        moisture: 4,
        activity: 4,
        mobility: 4,
        nutrition: 2,
        friction_shear: 1,
      };
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        "DEKUBITUS",
        data,
      );
      expect(score).toBe(19);
      expect(riskLevel).toBe("LOW");
    });

    it("returns null when a required key is missing", () => {
      const data = {
        sensory_perception: 2,
        moisture: 2,
        activity: 2,
        mobility: 2,
        nutrition: 2,
        // friction_shear missing
      };
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        "DEKUBITUS",
        data,
      );
      expect(score).toBeNull();
      expect(riskLevel).toBeNull();
    });
  });

  describe("STURZ (Timed Up and Go)", () => {
    it("returns HIGH risk when tug_seconds > 12", () => {
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        "STURZ",
        {
          tug_seconds: 15,
        },
      );
      expect(score).toBe(15);
      expect(riskLevel).toBe("HIGH");
    });

    it("returns MEDIUM risk when tug_seconds = 12", () => {
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        "STURZ",
        {
          tug_seconds: 12,
        },
      );
      expect(score).toBe(12);
      expect(riskLevel).toBe("MEDIUM");
    });

    it("returns LOW risk when tug_seconds < 11", () => {
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        "STURZ",
        {
          tug_seconds: 8,
        },
      );
      expect(score).toBe(8);
      expect(riskLevel).toBe("LOW");
    });

    it("returns null when tug_seconds is missing", () => {
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        "STURZ",
        {},
      );
      expect(score).toBeNull();
      expect(riskLevel).toBeNull();
    });
  });

  describe("ERNAEHRUNG (MNA)", () => {
    it("returns HIGH risk when mna_score < 17", () => {
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        "ERNAEHRUNG",
        {
          mna_score: 14,
        },
      );
      expect(score).toBe(14);
      expect(riskLevel).toBe("HIGH");
    });

    it("returns MEDIUM risk when mna_score = 17", () => {
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        "ERNAEHRUNG",
        {
          mna_score: 17,
        },
      );
      expect(score).toBe(17);
      expect(riskLevel).toBe("MEDIUM");
    });

    it("returns LOW risk when mna_score >= 24", () => {
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        "ERNAEHRUNG",
        {
          mna_score: 25,
        },
      );
      expect(score).toBe(25);
      expect(riskLevel).toBe("LOW");
    });

    it("sums answers array when mna_score not provided", () => {
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        "ERNAEHRUNG",
        {
          answers: [2, 3, 2, 1, 2, 1, 2, 1, 0, 1, 0, 1, 0, 1],
        },
      );
      expect(score).toBe(17);
      expect(riskLevel).toBe("MEDIUM");
    });

    it("returns null when neither mna_score nor answers provided", () => {
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        "ERNAEHRUNG",
        {},
      );
      expect(score).toBeNull();
      expect(riskLevel).toBeNull();
    });
  });

  describe("SCHMERZ (NRS)", () => {
    it("returns LOW risk for NRS 0", () => {
      const { riskLevel } = ExpertAssessmentsService.computeScore("SCHMERZ", {
        nrs_score: 0,
      });
      expect(riskLevel).toBe("LOW");
    });

    it("returns MEDIUM risk for NRS 5", () => {
      const { riskLevel } = ExpertAssessmentsService.computeScore("SCHMERZ", {
        nrs_score: 5,
      });
      expect(riskLevel).toBe("MEDIUM");
    });

    it("returns HIGH risk for NRS 8", () => {
      const { riskLevel } = ExpertAssessmentsService.computeScore("SCHMERZ", {
        nrs_score: 8,
      });
      expect(riskLevel).toBe("HIGH");
    });
  });

  describe("KONTINENZ", () => {
    it("returns LOW for VOLLSTÄNDIG", () => {
      const { riskLevel } = ExpertAssessmentsService.computeScore("KONTINENZ", {
        continence_profile: "VOLLSTÄNDIG",
      });
      expect(riskLevel).toBe("LOW");
    });

    it("returns HIGH for VOLLSTÄNDIG_INKONTINENT", () => {
      const { riskLevel } = ExpertAssessmentsService.computeScore("KONTINENZ", {
        continence_profile: "VOLLSTÄNDIG_INKONTINENT",
      });
      expect(riskLevel).toBe("HIGH");
    });
  });

  describe("WUNDEN", () => {
    it("returns LOW risk for 0 wounds", () => {
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        "WUNDEN",
        {
          wound_count: 0,
        },
      );
      expect(score).toBe(0);
      expect(riskLevel).toBe("LOW");
    });

    it("returns MEDIUM risk for 2 wounds", () => {
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        "WUNDEN",
        {
          wound_count: 2,
        },
      );
      expect(score).toBe(2);
      expect(riskLevel).toBe("MEDIUM");
    });

    it("returns HIGH risk for 3+ wounds", () => {
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        "WUNDEN",
        {
          wound_count: 5,
        },
      );
      expect(score).toBe(5);
      expect(riskLevel).toBe("HIGH");
    });
  });

  describe("Unknown type", () => {
    it("returns null for unknown standard type", () => {
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        "UNKNOWN_TYPE",
        {},
      );
      expect(score).toBeNull();
      expect(riskLevel).toBeNull();
    });
  });
});
