// @ts-nocheck
"use client";

import { useDocumentation } from "@/hooks/useDocumentation";
import type { DocSection } from "@/hooks/useDocumentation";
import React, { useState } from "react";
import { Badge } from "../atoms/Badge";
import { Button } from "../atoms/Button";
import { Input } from "../atoms/Input";
import { Card, CardContent, CardHeader } from "../molecules/Card";
import { MoodStatusPicker } from "@/components/dementia/MoodStatusPicker";
import { DementiaNoteInput } from "@/components/dementia/DementiaNoteInput";
import { saveDementiaDocumentation } from "@/lib/api/dementia";

interface DocumentationEditorProps {
  patientName: string;
  visitId: string;
  patientId: string;
  onSave?: (entryId: string) => void;
  onCancel?: () => void;
}

export const DocumentationEditor: React.FC<DocumentationEditorProps> = ({
  patientName,
  visitId,
  patientId,
  onSave,
  onCancel,
}) => {
  const doc = useDocumentation();
  const [section, setSection] = useState<DocSection>("progress");
  const [showTemplates, setShowTemplates] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedTemplateIndex, setSelectedTemplateIndex] = useState(-1);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [moodStatus, setMoodStatus] = useState<string | undefined>();
  const [dementiaNote, setDementiaNote] = useState<string>("");

  // Initialize entry if not already started
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentional mount-only effect — re-running on dep changes would reset in-progress entries
  React.useEffect(() => {
    if (!doc.currentEntry) {
      doc.startEntry(patientId, visitId, section);
    }
  }, []);

  const templates = doc.getTemplates(section);
  const currentContent = doc.currentEntry?.content || "";
  const isValidEntry = currentContent.trim().length > 0;

  const handleTemplateKeyboard = (e: React.KeyboardEvent) => {
    if (!showTemplates) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedTemplateIndex((prev) => (prev < templates.length - 1 ? prev + 1 : prev));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedTemplateIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === "Enter" && selectedTemplateIndex >= 0) {
      e.preventDefault();
      doc.applyTemplate(templates[selectedTemplateIndex]!);
      setShowTemplates(false);
      setSelectedTemplateIndex(-1);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setShowTemplates(false);
      setSelectedTemplateIndex(-1);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveError(null);
    try {
      const entry = doc.saveEntry();
      if (entry && onSave) {
        onSave(entry.id);
      }
      if (moodStatus || dementiaNote) {
        await saveDementiaDocumentation(visitId, {
          moodStatus,
          dementiaNote,
        });
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Ein Fehler beim Speichern der Dokumentation ist aufgetreten";
      setSaveError(errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      {/* Header */}
      <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 z-10">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-h2 font-bold">Dokumentation</h1>
          <button
            type="button"
            onClick={onCancel}
            className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-50"
            aria-label="Dokumentation schließen"
          >
            ✕
          </button>
        </div>
        <p className="text-caption text-slate-600 dark:text-slate-400">{patientName}</p>
      </div>

      {/* Section Tabs */}
      <div className="sticky top-14 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 flex gap-2 overflow-x-auto z-5">
        {(["sis", "care-plan", "progress"] as const).map((sec) => (
          <button
            type="button"
            key={sec}
            onClick={() => setSection(sec)}
            className={`
              px-3 py-2 rounded-md text-caption font-medium whitespace-nowrap
              transition-colors
              ${
                section === sec
                  ? "bg-primary-500 text-white"
                  : "bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-slate-50 hover:bg-slate-200 dark:hover:bg-slate-600"
              }
            `}
          >
            {sec === "sis" && "SIS"}
            {sec === "care-plan" && "Maßnahmen"}
            {sec === "progress" && "Verlauf"}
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
                type="button"
                onClick={() => {
                  setShowTemplates(!showTemplates);
                  setSelectedTemplateIndex(-1);
                }}
                onKeyDown={handleTemplateKeyboard}
                className="w-full text-left p-3 rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                aria-haspopup="listbox"
                aria-expanded={showTemplates}
              >
                <span className="text-body font-medium">
                  {doc.selectedTemplate?.name || "Vorlage auswählen..."}
                </span>
              </button>

              {showTemplates && (
                // biome-ignore lint/a11y/useFocusableInteractive: custom ARIA listbox widget — keyboard handled via onKeyDown on parent trigger
                // biome-ignore lint/a11y/useSemanticElements: listbox role requires div; <select> doesn't support rich content
                <div className="space-y-2" role="listbox">
                  {templates.map((tmpl, idx) => (
                    <button
                      type="button"
                      key={tmpl.id}
                      onClick={() => {
                        doc.applyTemplate(tmpl);
                        setShowTemplates(false);
                        setSelectedTemplateIndex(-1);
                      }}
                      onKeyDown={handleTemplateKeyboard}
                      className={`w-full text-left p-3 rounded-md transition-colors ${
                        selectedTemplateIndex === idx
                          ? "bg-primary-500 text-white dark:bg-primary-600"
                          : "bg-slate-100 dark:bg-slate-800 hover:bg-primary-100 dark:hover:bg-primary-900 text-slate-900 dark:text-slate-50"
                      }`}
                      // biome-ignore lint/a11y/useSemanticElements: button[role=option] inside ARIA listbox is valid per APG pattern
                      role="option"
                      aria-selected={selectedTemplateIndex === idx}
                    >
                      <p className="text-body font-medium">{tmpl.name}</p>
                      <p
                        className={`text-caption mt-1 ${
                          selectedTemplateIndex === idx
                            ? "text-primary-100"
                            : "text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        {tmpl.fields.join(" • ")}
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
            value={doc.currentEntry?.title || ""}
            onChange={(e) => doc.updateTitle?.(e.target.value)}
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

        {/* Demenz-Dokumentation */}
        <Card>
          <CardHeader>
            <h2 className="text-h3 font-semibold">Demenz-Dokumentation</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-body font-medium mb-2">Stimmung</p>
              <MoodStatusPicker value={moodStatus} onChange={setMoodStatus} compact />
            </div>
            <DementiaNoteInput value={dementiaNote} onChange={setDementiaNote} />
          </CardContent>
        </Card>

        {/* Voice Input Placeholder */}
        <Card>
          <CardContent className="py-4">
            <button
              type="button"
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
            <Badge variant="info">Status: {doc.currentEntry.status}</Badge>
            <Badge variant="default">
              {new Date(doc.currentEntry.updatedAt || Date.now()).toLocaleTimeString("de-DE", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </Badge>
          </div>
        )}

        {/* Error Message */}
        {saveError && (
          <div className="p-4 bg-error-50 dark:bg-error-950 rounded-md border border-error-200 dark:border-error-800">
            <p className="text-body font-medium text-error-900 dark:text-error-100">
              ⚠ Fehler beim Speichern
            </p>
            <p className="text-caption text-error-700 dark:text-error-300 mt-1">{saveError}</p>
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

          <Button fullWidth variant="ghost" size="lg" onClick={onCancel}>
            Abbrechen
          </Button>
        </div>
      </div>
    </div>
  );
};

DocumentationEditor.displayName = "DocumentationEditor";
