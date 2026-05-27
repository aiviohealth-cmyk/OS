// Risk Cockpit Types

export type AssessmentType = "barthel" | "braden" | "nrs" | "fall-risk" | "bmi" | "mini-cog";

export type AssessmentStatus = "ok" | "due_soon" | "overdue";

export interface Assessment {
  id: string;
  clientId: string;
  patientId: string;
  type: AssessmentType;
  status: AssessmentStatus;
  lastAssessmentDate?: string;
  nextDueDate?: string;
  score?: number;
}

export interface ClientRiskProfile {
  id: string;
  clientId: string;
  patientId: string;
  clientName: string;
  assessments: Assessment[];
  hasOverdue: boolean;
  hasDueSoon: boolean;
  nextTourDate?: string;
}

export interface RiskCockpitData {
  clients: ClientRiskProfile[];
  summary: {
    total: number;
    withOverdue: number;
    withDueSoon: number;
    ok: number;
  };
}

export interface RiskCockpitFilters {
  tourToday: boolean;
  overdue: boolean;
  dueSoon: boolean;
}
