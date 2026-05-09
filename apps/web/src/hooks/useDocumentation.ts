import { useState, useCallback } from "react";

export type DocSection = "sis" | "care-plan" | "progress";

export interface DocEntry {
  id: string;
  patientId: string;
  visitId: string;
  section: DocSection;
  title: string;
  content: string;
  templateId?: string;
  voiceRecordingId?: string;
  status: "draft" | "pending-sync" | "synced";
  createdAt: Date;
  updatedAt: Date;
}

export interface DocTemplate {
  id: string;
  name: string;
  section: DocSection;
  content: string;
  fields: string[];
}

const mockTemplates: DocTemplate[] = [
  // SIS Templates
  {
    id: "tmpl-1",
    name: "Standardevaluation SIS",
    section: "sis",
    content: "SIS-Punkte: __\nBereich: __\nBemerkungen: __",
    fields: ["SIS-Punkte", "Bereich", "Bemerkungen"],
  },
  {
    id: "tmpl-4",
    name: "SIS Erstassessment",
    section: "sis",
    content:
      "Kognition & Kommunikation: __\nMobilität & Beweglichkeit: __\nKrankheitsbewältigung: __\nSelbstversorgung: __\nSoziale Beziehungen: __\nWohnen & Häuslichkeit: __\nIndividuelle Risiken (Dekubitus/Sturz/Kontraktur): __\nHauptproblem: __",
    fields: [
      "Kognition",
      "Mobilität",
      "Krankheitsbewältigung",
      "Selbstversorgung",
      "Soziales",
      "Wohnen",
      "Risiken",
      "Hauptproblem",
    ],
  },
  {
    id: "tmpl-5",
    name: "Kognitions-Assessment",
    section: "sis",
    content:
      "Orientierung (Person/Ort/Zeit): __\nGedächtnisleistung: __\nKommunikationsfähigkeit: __\nVerhaltensauffälligkeiten: __\nPflegerelevante Besonderheiten: __",
    fields: [
      "Orientierung",
      "Gedächtnis",
      "Kommunikation",
      "Verhalten",
      "Besonderheiten",
    ],
  },
  {
    id: "tmpl-9",
    name: "Schmerzassessment",
    section: "sis",
    content:
      "Schmerzlokalisation: __\nSchmerzintensität (NRS 0-10): __\nSchmerzqualität: __\nSchmerzauslöser: __\nSchmerzlinderung durch: __\nAktuelle Schmerzmedikation: __",
    fields: [
      "Lokalisation",
      "Intensität (NRS)",
      "Qualität",
      "Auslöser",
      "Linderung",
      "Medikation",
    ],
  },
  // Care-Plan Templates
  {
    id: "tmpl-2",
    name: "Maßnahmenplanung",
    section: "care-plan",
    content: "Ziel: __\nMaßnahmen: __\nFrequenz: __",
    fields: ["Ziel", "Maßnahmen", "Frequenz"],
  },
  {
    id: "tmpl-10",
    name: "Maßnahmenaktualisierung",
    section: "care-plan",
    content:
      "Geänderter Bereich: __\nBisherige Maßnahme: __\nNeue Maßnahme: __\nGrund der Änderung: __\nGültig ab: __",
    fields: [
      "Bereich",
      "Bisherige Maßnahme",
      "Neue Maßnahme",
      "Grund",
      "Datum",
    ],
  },
  // Progress Templates
  {
    id: "tmpl-3",
    name: "Verlaufsdokumentation",
    section: "progress",
    content: "Beobachtung: __\nAktion: __\nErgebnis: __",
    fields: ["Beobachtung", "Aktion", "Ergebnis"],
  },
  {
    id: "tmpl-6",
    name: "Wundversorgung",
    section: "progress",
    content:
      "Wundlokalisation: __\nWundgröße (cm): __\nWundtiefe: __\nWundrand: __\nWundexsudat: __\nDurchgeführte Maßnahmen: __\nVerwendete Materialien: __\nNächste Versorgung: __",
    fields: [
      "Lokalisation",
      "Größe",
      "Tiefe",
      "Wundrand",
      "Exsudat",
      "Maßnahmen",
      "Material",
      "Nächster Termin",
    ],
  },
  {
    id: "tmpl-7",
    name: "Medikamentengabe",
    section: "progress",
    content:
      "Medikament: __\nDosierung: __\nApplikationsform: __\nUhrzeit: __\nWirkung/Reaktion: __\nBesonderheiten: __",
    fields: [
      "Medikament",
      "Dosierung",
      "Form",
      "Uhrzeit",
      "Reaktion",
      "Besonderheiten",
    ],
  },
  {
    id: "tmpl-8",
    name: "Sturzereignis",
    section: "progress",
    content:
      "Datum/Uhrzeit: __\nSturzort: __\nSturzhergang: __\nVerletzungen: __\nSofortmaßnahmen: __\nArzt informiert: □ Ja  □ Nein\nAngehörige informiert: □ Ja  □ Nein\nFolgemaßnahmen: __",
    fields: [
      "Zeitpunkt",
      "Ort",
      "Hergang",
      "Verletzungen",
      "Sofortmaßnahmen",
      "Arzt informiert",
      "Angehörige",
      "Folge",
    ],
  },
];

export function useDocumentation() {
  const [entries, setEntries] = useState<DocEntry[]>([]);
  const [currentEntry, setCurrentEntry] = useState<Partial<DocEntry> | null>(
    null,
  );
  const [selectedTemplate, setSelectedTemplate] = useState<DocTemplate | null>(
    null,
  );

  const startEntry = useCallback(
    (patientId: string, visitId: string, section: DocSection) => {
      setCurrentEntry({
        id: `doc-${Date.now()}`,
        patientId,
        visitId,
        section,
        title: "",
        content: "",
        status: "draft",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    },
    [],
  );

  const applyTemplate = useCallback(
    (template: DocTemplate) => {
      setSelectedTemplate(template);
      if (currentEntry) {
        setCurrentEntry({
          ...currentEntry,
          title: template.name,
          content: template.content,
          templateId: template.id,
        });
      }
    },
    [currentEntry],
  );

  const updateContent = useCallback(
    (content: string) => {
      if (currentEntry) {
        setCurrentEntry({
          ...currentEntry,
          content,
          updatedAt: new Date(),
        });
      }
    },
    [currentEntry],
  );

  const updateTitle = useCallback(
    (title: string) => {
      if (currentEntry) {
        setCurrentEntry({
          ...currentEntry,
          title,
          updatedAt: new Date(),
        });
      }
    },
    [currentEntry],
  );

  const saveEntry = useCallback(() => {
    if (currentEntry?.id && currentEntry.content) {
      const entry = {
        id: currentEntry.id,
        patientId: currentEntry.patientId || "",
        visitId: currentEntry.visitId || "",
        section: currentEntry.section || ("progress" as DocSection),
        title: currentEntry.title || "Untitled",
        content: currentEntry.content,
        templateId: currentEntry.templateId,
        status: "pending-sync" as const,
        createdAt: currentEntry.createdAt || new Date(),
        updatedAt: new Date(),
      };
      setEntries((prev) => [...prev, entry]);
      setCurrentEntry(null);
      setSelectedTemplate(null);
      return entry;
    }
    return null;
  }, [currentEntry]);

  const getTemplates = useCallback((section: DocSection) => {
    return mockTemplates.filter((t) => t.section === section);
  }, []);

  return {
    entries,
    currentEntry,
    selectedTemplate,
    startEntry,
    applyTemplate,
    updateContent,
    updateTitle,
    saveEntry,
    getTemplates,
    mockTemplates,
  };
}
