/**
 * Domain model types for Doku-Modul.
 * Aligned with technical spec: 6-table schema with multi-tenant RLS.
 */

// Base entity
export interface BaseEntity {
  id: string;
  tenantId: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}

// Doc Entry (Pflegedokumentation entry)
export interface DocEntry extends BaseEntity {
  patientId: string;
  authorId: string;
  type: "sis_assessment" | "care_plan" | "visit_note" | "incident_report";
  title: string;
  body: string;
  tags?: string[];
  syncedAt?: Date;
}

// SIS Assessment (Strukturierte Informationssammlung)
export interface SISAssessment extends BaseEntity {
  patientId: string;
  assessorId: string;
  completedAt: Date;
  data: Record<string, unknown>; // SIS domain areas
  syncedAt?: Date;
}

// Care Plan (Maßnahmenplanung)
export interface CarePlan extends BaseEntity {
  patientId: string;
  createdByUserId: string;
  status: "draft" | "active" | "archived";
  validFrom: Date;
  validUntil?: Date;
  syncedAt?: Date;
}

// Care Plan Item (individual measure)
export interface CarePlanItem extends BaseEntity {
  carePlanId: string;
  measure: string;
  frequency: "daily" | "weekly" | "as_needed";
  responsible: string;
  completed: boolean;
}

// Doc Template (reusable template)
export interface DocTemplate extends BaseEntity {
  name: string;
  category: "visit_note" | "incident" | "therapy" | "medication";
  content: string;
  fields: TemplateField[];
  isPublic: boolean;
}

export interface TemplateField {
  id: string;
  name: string;
  type: "text" | "checkbox" | "select" | "date" | "number";
  required: boolean;
  options?: string[];
}

// Voice Transcription (for voice input)
export interface VoiceTranscription extends BaseEntity {
  docEntryId: string;
  audioUrl: string;
  transcript: string;
  confidence: number;
  language: "de" | "en";
}

// API Responses
export interface ApiResponse<T> {
  data: T;
  meta?: {
    total?: number;
    offset?: number;
    limit?: number;
  };
}

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}

// ===== TOUR-MODUL TYPES =====

// Tour (daily tour for a nurse)
export interface Tour extends BaseEntity {
  nurseId: string;
  date: Date;
  status: "draft" | "scheduled" | "in_progress" | "completed";
  notes?: string;
}

// Visit (single patient visit within a tour)
export interface Visit extends BaseEntity {
  tourId: string;
  patientId: string;
  position: number;
  plannedStart?: string;
  plannedDurationMin?: number;
  actualStart?: string;
  actualEnd?: string;
  status: "pending" | "active" | "completed";
<<<<<<< HEAD
=======
  patientAddress?: string;
>>>>>>> develop
}

// Leistung (care service at a visit)
export interface VisitLeistung extends BaseEntity {
  visitId: string;
  leistungskomplexId: string;
  quantity: number;
  performedAt?: Date;
}

// Check event (check-in / check-out)
export interface CheckEvent extends BaseEntity {
  visitId: string;
  type: "check_in" | "check_out";
  timestamp: Date;
  gpsLat?: number;
  gpsLng?: number;
  deviceId?: string;
  syncedAt?: Date;
}

// Sync state
export interface SyncState {
  isOnline: boolean;
  lastSync?: Date;
  queuedItems: number;
  isSyncing: boolean;
}
