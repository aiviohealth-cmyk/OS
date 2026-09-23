export type OpenQuestionStatus = "offen" | "beantwortet";

export interface OpenQuestion {
  id: string;
  frage: string;
  haeufigkeit: number;
  zuletztGestellt: string;
  status: OpenQuestionStatus;
  vonTicket?: string;
  vonName?: string;
}

export type KnowledgeEntryStatus = "aktiv" | "deaktiviert" | "abgelaufen";

export type KnowledgeCategory =
  | "Allgemein"
  | "Verordnung"
  | "Termin"
  | "Abrechnung"
  | "Krankmeldung"
  | "Sonstiges";

export interface KnowledgeEntry {
  id: string;
  titel: string;
  kategorie: KnowledgeCategory;
  gueltigBis: string | null;
  status: KnowledgeEntryStatus;
  wissenseintrag: string;
  quelle?: string;
  createdAt: string;
  genutzt?: number;
  zuletztGenutzt?: string;
  geaendertVon?: string;
  geaendertAm?: string;
}
