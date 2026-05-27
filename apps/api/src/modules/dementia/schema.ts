export interface DementiaProfile {
  id: string;
  clientId: string;
  cognitiveScore: number;
  assessmentDate: string;
  biographyData: string;
  nextAssessmentDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface Biography {
  id: string;
  clientId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface CareContinuity {
  id: string;
  tourAssignmentId: string;
  primaryCaregiverId: string;
  alertOnChange: boolean;
  createdAt: string;
  updatedAt: string;
}
