import { eq, and, desc, sql } from "drizzle-orm";
import { db, patientAssessments, type PatientAssessment } from "@aivio/db";
import { tours, visits } from "@aivio/db";

export type DueStatus = "ok" | "due_soon" | "overdue";

export interface AssessmentDueResult {
  status: DueStatus;
  dueDate: Date;
  nextVisitDate: Date | null;
  lastAssessmentDate: Date | null;
  intervalDays: number | null;
}

const DUE_SOON_THRESHOLD_DAYS = 7;

export class AssessmentDueCalculator {
  constructor(private tenantId: string) {}

  async calculateDueStatus(
    patientId: string,
    assessmentType: string
  ): Promise<AssessmentDueResult> {
    const lastAssessment = await this.getLastAssessment(patientId, assessmentType);

    const intervalDays = lastAssessment?.intervalDays
      ? Number.parseInt(lastAssessment.intervalDays, 10)
      : null;
    const lastDate = lastAssessment?.assessmentDatum
      ? new Date(lastAssessment.assessmentDatum)
      : null;

    const nextVisitDate = await this.getNextTourVisitDate(patientId);

    if (!lastDate || !intervalDays) {
      return {
        status: "ok",
        dueDate: new Date(),
        nextVisitDate: nextVisitDate,
        lastAssessmentDate: lastDate,
        intervalDays: intervalDays,
      };
    }

    const dueDate = new Date(lastDate);
    dueDate.setDate(dueDate.getDate() + intervalDays);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (dueDate < today) {
      return {
        status: "overdue",
        dueDate,
        nextVisitDate,
        lastAssessmentDate: lastDate,
        intervalDays,
      };
    }

    const daysUntilDue = Math.floor((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (daysUntilDue <= DUE_SOON_THRESHOLD_DAYS) {
      return {
        status: "due_soon",
        dueDate,
        nextVisitDate,
        lastAssessmentDate: lastDate,
        intervalDays,
      };
    }

    return {
      status: "ok",
      dueDate,
      nextVisitDate,
      lastAssessmentDate: lastDate,
      intervalDays,
    };
  }

  private async getLastAssessment(
    patientId: string,
    assessmentType: string
  ): Promise<{
    id: string;
    assessmentDatum: string;
    intervalDays: string | null;
  } | null> {
    const result = await db
      .select({
        id: patientAssessments.id,
        assessmentDatum: patientAssessments.assessmentDatum,
        intervalDays: patientAssessments.intervalDays,
      })
      .from(patientAssessments)
      .where(
        and(
          eq(patientAssessments.patientId, patientId),
          eq(patientAssessments.assessmentType, assessmentType as any),
          eq(patientAssessments.tenantId, this.tenantId)
        )
      )
      .orderBy(desc(patientAssessments.assessmentDatum))
      .limit(1);

    return result[0] || null;
  }

  private async getNextTourVisitDate(patientId: string): Promise<Date | null> {
    const today = new Date().toISOString().split("T")[0];

    const result = await db
      .select({
        date: tours.date,
      })
      .from(tours)
      .innerJoin(visits, eq(visits.tourId, tours.id))
      .where(
        and(
          eq(visits.patientId, patientId),
          eq(tours.status, "scheduled"),
          sql`${tours.date} >= ${today}`
        )
      )
      .orderBy(tours.date)
      .limit(1);

    if (!result[0]) {
      return null;
    }

    return result[0].date ? new Date(result[0].date) : null;
  }
}
