// Voice Documentation Activation Sequence — backend trigger configuration.
// References voice_documentation_email_sequence.json for content/subject/UTM data.
// Delivery SLA: < 30s from trigger event via email queue.

import sequenceJson from "./voice_documentation_email_sequence.json" with { type: "json" };

export const VOICE_DOCUMENTATION_SEQUENCE_ID = "voice_documentation_q2_phase2";

export interface EmailScheduleEntry {
  emailId: string;
  day: number;
  subject: string;
  templateId: string;
  utmCampaign: string;
  utmContent: string;
  emailType: string;
}

// Derived from canonical JSON so this file never drifts from the content spec.
export const VOICE_DOCUMENTATION_SEQUENCE: EmailScheduleEntry[] = sequenceJson.sequence.emails.map(
  (email) => ({
    emailId: email.id,
    day: email.day,
    subject: email.subject,
    templateId: email.id,
    utmCampaign: `voice_day${email.day}`,
    utmContent: email.content.cta.link.match(/utm_content=([^&]+)/)?.[1] ?? "",
    emailType: email.type,
  })
);

export const SEQUENCE_TRIGGER_EVENT = sequenceJson.sequence.trigger.event; // "user_signed_up"
export const SEQUENCE_SEGMENT = sequenceJson.sequence.trigger.segment;
export const CAMPAIGN_ID = VOICE_DOCUMENTATION_SEQUENCE_ID;

// Day N send time = user.createdAt + N calendar days at 09:00 UTC.
export function computeSendAt(userCreatedAt: Date, dayOffset: number): Date {
  const sendAt = new Date(userCreatedAt);
  sendAt.setUTCDate(sendAt.getUTCDate() + dayOffset);
  sendAt.setUTCHours(9, 0, 0, 0);
  return sendAt;
}
