// Activation Tracking Event Types
// Source of truth for all event type strings — matches the CMO activation spec.
// Add new event types here; never use bare string literals in application code.

export const EventTypes = {
  // --- Onboarding Funnel ---
  USER_SIGNUP_STARTED: "user.signup.started",
  USER_SIGNUP_COMPLETED: "user.signup.completed",
  TRIAL_ACTIVATED: "trial.activated",
  TRIAL_EMAIL_VERIFIED: "trial.email_verified",
  ONBOARDING_WIZARD_STARTED: "onboarding.wizard_started",
  ONBOARDING_PATIENT_DATA_IMPORTED: "onboarding.patient_data_imported",
  ONBOARDING_USERS_INVITED: "onboarding.users_invited",
  ONBOARDING_WIZARD_COMPLETED: "onboarding.wizard_completed",

  // --- Aha-Moment Events (commitment signals) ---
  FEATURE_TOUR_CREATED: "feature.tour_created",
  FEATURE_VISIT_CHECKIN: "feature.visit_checkin",
  FEATURE_BILLING_PREPARED: "feature.billing_prepared",
  FEATURE_BILLING_SUBMITTED: "feature.billing_submitted", // ACTIVATION MILESTONE

  // --- Adoption Depth ---
  FEATURE_LEISTUNGSKOMPLEX_CONFIGURED: "feature.leistungskomplex_configured",
  FEATURE_KOSTENTRAEGER_SETUP: "feature.kostentraeger_setup",
  API_INTEGRATION_CONNECTED: "api.integration_connected",
  FEATURE_NPS_RESPONSE_SUBMITTED: "feature.nps_response_submitted",

  // --- Churn / Risk ---
  TRIAL_ABANDONED: "trial.abandoned",
  USER_CHURNED: "user.churned",
  USER_SUPPORT_TICKET_OPENED: "user.support_ticket_opened",
  FEATURE_ERROR_ENCOUNTERED: "feature.error_encountered",

  // --- Voice Email Activation Sequence (Phase 2 Q2) ---
  VOICE_ACTIVATION_EMAIL_SENT: "voice_activation_email_sent",
  VOICE_ACTIVATION_EMAIL_CLICKED: "voice_activation_email_clicked",
  VOICE_DOCUMENTATION_ACTIVATED: "voice_documentation_activated",

  // --- Stammdaten (server-side) ---
  STAMMDATEN_PATIENT_CREATED: "stammdaten.patient.created",
  STAMMDATEN_PATIENT_UPDATED: "stammdaten.patient.updated",
  STAMMDATEN_PATIENT_DELETED: "stammdaten.patient.deleted",
  STAMMDATEN_PATIENT_CONTACT_CREATED: "stammdaten.patient_contact.created",
  STAMMDATEN_PATIENT_CONTACT_UPDATED: "stammdaten.patient_contact.updated",
  STAMMDATEN_PATIENT_CONTACT_DELETED: "stammdaten.patient_contact.deleted",
  STAMMDATEN_STAFF_CREATED: "stammdaten.staff.created",
  STAMMDATEN_STAFF_UPDATED: "stammdaten.staff.updated",
  STAMMDATEN_CONTRACT_CREATED: "stammdaten.contract.created",
  STAMMDATEN_KOSTENTRAEGER_CREATED: "stammdaten.kostentraeger.created",
  STAMMDATEN_PATIENT_KOSTRAENTRAEGER_CREATED: "stammdaten.patient_kostentraeger.created",
  STAMMDATEN_PATIENT_KOSTRAENTRAEGER_UPDATED: "stammdaten.patient_kostentraeger.updated",
  STAMMDATEN_PATIENT_KOSTRAENTRAEGER_DELETED: "stammdaten.patient_kostentraeger.deleted",
  STAMMDATEN_DEMENTIA_ASSESSMENT_CREATED: "stammdaten.dementia_assessment.created",
  STAMMDATEN_DEMENTIA_ASSESSMENT_UPDATED: "stammdaten.dementia_assessment.updated",
  STAMMDATEN_DEMENTIA_ASSESSMENT_DELETED: "stammdaten.dementia_assessment.deleted",
  STAMMDATEN_DEMENTIA_PROFILE_CREATED: "stammdaten.dementia_profile.created",
  STAMMDATEN_CARE_CONTINUITY_ACTIVATED: "stammdaten.care_continuity.activated",

  // --- Voice Activation Email (server-side) ---
  VOICE_ACTIVATION_EMAIL_OPENED: "voice_activation_email_opened",
} as const;

export type EventType = (typeof EventTypes)[keyof typeof EventTypes];

export interface TrackingEventPayload {
  eventType: EventType | string;
  tenantId?: string;
  userId?: string;
  sessionId?: string;
  properties?: Record<string, unknown>;
  occurredAt?: string; // ISO 8601 — if omitted, server stamps now()
  source?: "web" | "mobile" | "api" | "server";
  schemaVersion?: string;
}
