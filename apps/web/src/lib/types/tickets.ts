export interface Ticket {
  id: string;
  number: string;
  title: string;
  category: TicketCategory;
  urgency: UrgencyLevel;
  status: TicketStatus;
  assignee: TicketAssignee;
  caller: string;
  callerPhone?: string;
  createdAt: string;
  openedAt: string;
  duration?: number;
  transcriptUrl?: string;
  audioUrl?: string;
  summary?: string;
  nextStep?: string;
  contactId?: string;
  contactName?: string;
  contactSubline?: string;
  isUrgent: boolean;
  isFromCall: boolean;
}

export type TicketCategory =
  | "rueckruf"
  | "verordnung"
  | "termin"
  | "abrechnung"
  | "krankmeldung"
  | "sonstiges"
  | "notfall";

export type TicketStatus = "offen" | "in_bearbeitung" | "erledigt";

export type UrgencyLevel = "notfall" | "dringend" | "normal";

export interface TicketAssignee {
  type: "ki_mira" | "staff";
  id: string;
  name: string;
  shortName?: string;
  role?: string;
  avatarUrl?: string;
}

export interface TicketHistoryEntry {
  id: string;
  type: "call" | "note" | "assignment" | "status_change" | "resource_access";
  timestamp: string;
  label: string;
  sublabel?: string;
  hasAudio?: boolean;
  hasTranscript?: boolean;
  resources?: TicketResource[];
}

export interface TicketResource {
  id: string;
  icon: string;
  label: string;
  kind: string;
}

export interface StaffMember {
  id: string;
  name: string;
  shortName: string;
  role: string;
  avatarUrl?: string;
  isCurrentUser?: boolean;
  isMira?: boolean;
}

export interface TicketFilter {
  id: string;
  label: string;
  count: number;
}
