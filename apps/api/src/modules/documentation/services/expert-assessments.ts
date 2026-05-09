import {
  type TenantId,
  createTenantDb,
  expertAssessments,
  eq,
  and,
  desc,
} from "@aivio/db";
import type {
  CreateExpertAssessment,
  UpdateExpertAssessment,
} from "../schemas/index.js";

export class ExpertAssessmentsService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async findByPatientId(patientId: string, standardType?: string) {
    const db = await createTenantDb(this.tenantId);

    const conditions: any[] = [
      eq(expertAssessments.patientId, patientId),
      eq(expertAssessments.tenantId, this.tenantId),
    ];

    if (standardType) {
      conditions.push(eq(expertAssessments.standardType, standardType as any));
    }

    return db.query.expertAssessments.findMany({
      where: and(...conditions),
      orderBy: desc(expertAssessments.assessmentDate),
    });
  }

  async findById(id: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.expertAssessments.findFirst({
      where: and(
        eq(expertAssessments.id, id),
        eq(expertAssessments.tenantId, this.tenantId),
      ),
    });
  }

  async create(data: CreateExpertAssessment, createdBy: string) {
    const db = await createTenantDb(this.tenantId);

    const [inserted] = await db
      .insert(expertAssessments)
      .values({
        tenantId: this.tenantId,
        patientId: data.patientId,
        standardType: data.standardType,
        assessmentDate: data.assessmentDate,
        data: data.data,
        createdBy,
        clientId: data.clientId ?? null,
      } as any)
      .returning();

    const { score, riskLevel } = ExpertAssessmentsService.computeScore(
      data.standardType,
      data.data,
    );

    const [result] = await db
      .update(expertAssessments)
      .set({
        score: score != null ? String(score) : null,
        riskLevel: riskLevel as any,
        updatedAt: new Date(),
      } as any)
      .where(eq(expertAssessments.id, (inserted as any).id))
      .returning();

    return result;
  }

  async update(id: string, data: UpdateExpertAssessment) {
    const db = await createTenantDb(this.tenantId);

    const existing = await db.query.expertAssessments.findFirst({
      where: and(
        eq(expertAssessments.id, id),
        eq(expertAssessments.tenantId, this.tenantId),
      ),
    });

    if (!existing) return null;

    const setFields: Record<string, unknown> = { updatedAt: new Date() };

    if (data.assessmentDate !== undefined) {
      setFields["assessmentDate"] = data.assessmentDate;
    }
    if (data.reviewedBy !== undefined) {
      setFields["reviewedBy"] = data.reviewedBy;
      setFields["reviewedAt"] = new Date();
    }
    if (data.data !== undefined) {
      setFields["data"] = data.data;
      const { score, riskLevel } = ExpertAssessmentsService.computeScore(
        (existing as any).standardType,
        data.data,
      );
      setFields["score"] = score != null ? String(score) : null;
      setFields["riskLevel"] = riskLevel;
    }

    const [result] = await db
      .update(expertAssessments)
      .set(setFields as any)
      .where(
        and(
          eq(expertAssessments.id, id),
          eq(expertAssessments.tenantId, this.tenantId),
        ),
      )
      .returning();

    return result;
  }

  static computeScore(
    standardType: string,
    data: Record<string, unknown>,
  ): { score: number | null; riskLevel: string | null } {
    if (standardType === "DEKUBITUS") {
      const keys = [
        "sensory_perception",
        "moisture",
        "activity",
        "mobility",
        "nutrition",
        "friction_shear",
      ];
      for (const key of keys) {
        if (data[key] == null) return { score: null, riskLevel: null };
      }
      const sum =
        (data["sensory_perception"] as number) +
        (data["moisture"] as number) +
        (data["activity"] as number) +
        (data["mobility"] as number) +
        (data["nutrition"] as number) +
        (data["friction_shear"] as number);
      let riskLevel: string;
      if (sum <= 12) {
        riskLevel = "HIGH";
      } else if (sum <= 14) {
        riskLevel = "MEDIUM";
      } else if (sum <= 18) {
        riskLevel = "MEDIUM";
      } else {
        riskLevel = "LOW";
      }
      return { score: sum, riskLevel };
    }

    if (standardType === "STURZ") {
      if (data["tug_seconds"] == null) return { score: null, riskLevel: null };
      const tug = data["tug_seconds"] as number;
      let riskLevel: string;
      if (tug > 12) {
        riskLevel = "HIGH";
      } else if (tug >= 11) {
        riskLevel = "MEDIUM";
      } else {
        riskLevel = "LOW";
      }
      return { score: tug, riskLevel };
    }

    if (standardType === "ERNAEHRUNG") {
      let mnaScore: number | null = null;
      if (data["mna_score"] != null) {
        mnaScore = data["mna_score"] as number;
      } else if (Array.isArray(data["answers"])) {
        mnaScore = (data["answers"] as number[]).reduce((a, b) => a + b, 0);
      }
      if (mnaScore == null) return { score: null, riskLevel: null };
      let riskLevel: string;
      if (mnaScore < 17) {
        riskLevel = "HIGH";
      } else if (mnaScore <= 23.5) {
        riskLevel = "MEDIUM";
      } else {
        riskLevel = "LOW";
      }
      return { score: mnaScore, riskLevel };
    }

    if (standardType === "SCHMERZ") {
      if (data["nrs_score"] == null) return { score: null, riskLevel: null };
      const nrs = data["nrs_score"] as number;
      let riskLevel: string;
      if (nrs <= 3) {
        riskLevel = "LOW";
      } else if (nrs <= 6) {
        riskLevel = "MEDIUM";
      } else {
        riskLevel = "HIGH";
      }
      return { score: nrs, riskLevel };
    }

    if (standardType === "KONTINENZ") {
      if (data["continence_profile"] == null)
        return { score: null, riskLevel: null };
      const profile = data["continence_profile"] as string;
      const map: Record<string, string> = {
        VOLLSTÄNDIG: "LOW",
        ÜBERWIEGEND: "LOW",
        TEILWEISE: "MEDIUM",
        ÜBERWIEGEND_INKONTINENT: "HIGH",
        VOLLSTÄNDIG_INKONTINENT: "HIGH",
      };
      const riskLevel = map[profile] ?? null;
      return { score: null, riskLevel };
    }

    if (standardType === "WUNDEN") {
      if (data["wound_count"] == null) return { score: null, riskLevel: null };
      const count = data["wound_count"] as number;
      let riskLevel: string;
      if (count === 0) {
        riskLevel = "LOW";
      } else if (count <= 2) {
        riskLevel = "MEDIUM";
      } else {
        riskLevel = "HIGH";
      }
      return { score: count, riskLevel };
    }

    return { score: null, riskLevel: null };
  }
}
