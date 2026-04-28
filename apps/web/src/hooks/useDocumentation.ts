import { useState, useCallback } from 'react'

export type DocSection = 'sis' | 'care-plan' | 'progress'

export interface DocEntry {
  id: string
  patientId: string
  visitId: string
  section: DocSection
  title: string
  content: string
  templateId?: string
  voiceRecordingId?: string
  status: 'draft' | 'pending-sync' | 'synced'
  createdAt: Date
  updatedAt: Date
}

export interface DocTemplate {
  id: string
  name: string
  section: DocSection
  content: string
  fields: string[]
}

const mockTemplates: DocTemplate[] = [
  {
    id: 'tmpl-1',
    name: 'Standardevaluation SIS',
    section: 'sis',
    content: 'SIS-Punkte: __\nBereich: __\nBemerkungen: __',
    fields: ['SIS-Punkte', 'Bereich', 'Bemerkungen'],
  },
  {
    id: 'tmpl-2',
    name: 'Maßnahmenplanung',
    section: 'care-plan',
    content: 'Ziel: __\nMaßnahmen: __\nFrequenz: __',
    fields: ['Ziel', 'Maßnahmen', 'Frequenz'],
  },
  {
    id: 'tmpl-3',
    name: 'Verlaufsdokumentation',
    section: 'progress',
    content: 'Beobachtung: __\nAktion: __\nErgebnis: __',
    fields: ['Beobachtung', 'Aktion', 'Ergebnis'],
  },
]

export function useDocumentation() {
  const [entries, setEntries] = useState<DocEntry[]>([])
  const [currentEntry, setCurrentEntry] = useState<Partial<DocEntry> | null>(null)
  const [selectedTemplate, setSelectedTemplate] = useState<DocTemplate | null>(null)

  const startEntry = useCallback((patientId: string, visitId: string, section: DocSection) => {
    setCurrentEntry({
      id: `doc-${Date.now()}`,
      patientId,
      visitId,
      section,
      title: '',
      content: '',
      status: 'draft',
      createdAt: new Date(),
      updatedAt: new Date(),
    })
  }, [])

  const applyTemplate = useCallback((template: DocTemplate) => {
    setSelectedTemplate(template)
    if (currentEntry) {
      setCurrentEntry({
        ...currentEntry,
        title: template.name,
        content: template.content,
        templateId: template.id,
      })
    }
  }, [currentEntry])

  const updateContent = useCallback((content: string) => {
    if (currentEntry) {
      setCurrentEntry({
        ...currentEntry,
        content,
        updatedAt: new Date(),
      })
    }
  }, [currentEntry])

  const saveEntry = useCallback(() => {
    if (currentEntry && currentEntry.id && currentEntry.content) {
      const entry = {
        id: currentEntry.id,
        patientId: currentEntry.patientId || '',
        visitId: currentEntry.visitId || '',
        section: currentEntry.section || 'progress' as DocSection,
        title: currentEntry.title || 'Untitled',
        content: currentEntry.content,
        templateId: currentEntry.templateId,
        status: 'pending-sync' as const,
        createdAt: currentEntry.createdAt || new Date(),
        updatedAt: new Date(),
      }
      setEntries((prev) => [...prev, entry])
      setCurrentEntry(null)
      setSelectedTemplate(null)
      return entry
    }
    return null
  }, [currentEntry])

  const getTemplates = useCallback((section: DocSection) => {
    return mockTemplates.filter((t) => t.section === section)
  }, [])

  return {
    entries,
    currentEntry,
    selectedTemplate,
    startEntry,
    applyTemplate,
    updateContent,
    saveEntry,
    getTemplates,
    mockTemplates,
  }
}
