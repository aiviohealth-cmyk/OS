'use client'

import React, { useState } from 'react'
import { Button } from '../atoms/Button'
import { Badge } from '../atoms/Badge'
import { Input } from '../atoms/Input'
import { Card, CardContent, CardHeader } from '../molecules/Card'
import { useDocumentation } from '@/hooks/useDocumentation'
import type { DocSection } from '@/hooks/useDocumentation'

interface DocumentationEditorProps {
  patientName: string
  visitId: string
  patientId: string
  onSave?: (entryId: string) => void
  onCancel?: () => void
}

export const DocumentationEditor: React.FC<DocumentationEditorProps> = ({
  patientName,
  visitId,
  patientId,
  onSave,
  onCancel,
}) => {
  const doc = useDocumentation()
  const [section, setSection] = useState<DocSection>('progress')
  const [showTemplates, setShowTemplates] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Initialize entry if not already started
  React.useEffect(() => {
    if (!doc.currentEntry) {
      doc.startEntry(patientId, visitId, section)
    }
  }, [])

  const templates = doc.getTemplates(section)
  const currentContent = doc.currentEntry?.content || ''
  const isValidEntry = currentContent.trim().length > 0

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const entry = doc.saveEntry()
      if (entry && onSave) {
        onSave(entry.id)
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      {/* Header */}
      <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 z-10">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-h2 font-bold">Dokumentation</h1>
          <button
            onClick={onCancel}
            className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-50"
          >
            ✕
          </button>
        </div>
        <p className="text-caption text-slate-600 dark:text-slate-400">
          {patientName}
        </p>
      </div>

      {/* Section Tabs */}
      <div className="sticky top-14 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 flex gap-2 overflow-x-auto z-5">
        {(['sis', 'care-plan', 'progress'] as const).map((sec) => (
          <button
            key={sec}
            onClick={() => setSection(sec)}
            className={`
              px-3 py-2 rounded-md text-caption font-medium whitespace-nowrap
              transition-colors
              ${
                section === sec
                  ? 'bg-primary-500 text-white'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-slate-50 hover:bg-slate-200 dark:hover:bg-slate-600'
              }
            `}
          >
            {sec === 'sis' && 'SIS'}
            {sec === 'care-plan' && 'Maßnahmen'}
            {sec === 'progress' && 'Verlauf'}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="px-4 py-4 space-y-4">
        {/* Template Selector */}
        {templates.length > 0 && (
          <Card>
            <CardHeader>
              <h2 className="text-h3 font-semibold">Vorlage</h2>
            </CardHeader>
            <CardContent className="space-y-2">
              <button
                onClick={() => setShowTemplates(!showTemplates)}
                className="w-full text-left p-3 rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <span className="text-body font-medium">
                  {doc.selectedTemplate?.name || 'Vorlage auswählen...'}
                </span>
              </button>

              {showTemplates && (
                <div className="space-y-2">
                  {templates.map((tmpl) => (
                    <button
                      key={tmpl.id}
                      onClick={() => {
                        doc.applyTemplate(tmpl)
                        setShowTemplates(false)
                      }}
                      className="w-full text-left p-3 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-primary-100 dark:hover:bg-primary-900 transition-colors"
                    >
                      <p className="text-body font-medium text-slate-900 dark:text-slate-50">
                        {tmpl.name}
                      </p>
                      <p className="text-caption text-slate-600 dark:text-slate-400 mt-1">
                        {tmpl.fields.join(' • ')}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Title Input */}
        {!doc.selectedTemplate && (
          <Input
            label="Titel (optional)"
            placeholder="z.B. Wundversorgung durchgeführt"
            value={doc.currentEntry?.title || ''}
            onChange={(e) => {
              if (doc.currentEntry) {
                doc.currentEntry.title = e.target.value
              }
            }}
          />
        )}

        {/* Text Editor */}
        <Card>
          <CardHeader>
            <h2 className="text-h3 font-semibold">Inhalt</h2>
          </CardHeader>
          <CardContent>
            <textarea
              value={currentContent}
              onChange={(e) => doc.updateContent(e.target.value)}
              placeholder="Dokumentieren Sie die durchgeführte Pflege und Beobachtungen..."
              className="w-full h-48 p-3 border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none font-mono text-sm"
            />
            <p className="text-caption text-slate-600 dark:text-slate-400 mt-2">
              {currentContent.length} Zeichen
            </p>
          </CardContent>
        </Card>

        {/* Voice Input Placeholder */}
        <Card>
          <CardContent className="py-4">
            <button
              className="w-full flex items-center justify-center gap-2 p-3 rounded-md border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-950 transition-colors"
              title="Voice input coming in Phase 2"
            >
              <span className="text-2xl">🎤</span>
              <span className="text-body font-medium text-slate-600 dark:text-slate-400">
                Voice-Input (Phase 2)
              </span>
            </button>
          </CardContent>
        </Card>

        {/* Status Badge */}
        {doc.currentEntry && (
          <div className="flex justify-between items-center">
            <Badge variant="info">
              Status: {doc.currentEntry.status}
            </Badge>
            <Badge variant="default">
              {new Date(doc.currentEntry.updatedAt || Date.now()).toLocaleTimeString('de-DE', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Badge>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button
            fullWidth
            variant="primary"
            size="lg"
            disabled={!isValidEntry}
            isLoading={isSaving}
            onClick={handleSave}
          >
            ✓ Speichern
          </Button>

          <Button
            fullWidth
            variant="ghost"
            size="lg"
            onClick={onCancel}
          >
            Abbrechen
          </Button>
        </div>
      </div>
    </div>
  )
}

DocumentationEditor.displayName = 'DocumentationEditor'
