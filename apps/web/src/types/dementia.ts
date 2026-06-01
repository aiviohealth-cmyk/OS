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

export interface MoodStatus {
  id: string;
  code: "happy" | "calm" | "sad" | "anxious" | "angry" | "tired" | "agitated" | "confused";
  label: string;
  color: string;
}

export const MOOD_STATUS_OPTIONS: MoodStatus[] = [
  { id: "happy", code: "happy", label: "Fröhlich", color: "bg-green-100 text-green-700" },
  { id: "calm", code: "calm", label: "Ruhig", color: "bg-gray-100 text-[var(--brand-ink)]" },
  { id: "sad", code: "sad", label: "Traurig", color: "bg-gray-100 text-gray-700" },
  { id: "anxious", code: "anxious", label: "Ängstlich", color: "bg-yellow-100 text-yellow-700" },
  { id: "angry", code: "angry", label: "Verärgert", color: "bg-red-100 text-red-700" },
  { id: "tired", code: "tired", label: "Müde", color: "bg-purple-100 text-purple-700" },
  { id: "agitated", code: "agitated", label: "Aufgeregt", color: "bg-orange-100 text-orange-700" },
  { id: "confused", code: "confused", label: "Verwirrt", color: "bg-indigo-100 text-indigo-700" },
];
