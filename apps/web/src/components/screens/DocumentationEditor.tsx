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
import { AIStreamingOutput } from "@/components/atoms/AIStreamingOutput";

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
  const [aiOutput, setAiOutput] = useState<string>("");
  const [isAiStreaming, setIsAiStreaming] = useState<boolean>(false);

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
    <div className="min-h-screen bg-gray-50 dark:bg-[var(--surface-base-dark)] pb-20">
      {/* Header */}
      <div className="sticky top-0 bg-white dark:bg-[var(--surface-raised-dark)] border-b border-gray-200 dark:border-[var(--border-default-dark)] px-4 py-3 z-10">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-h2 font-bold">Dokumentation</h1>
          <button
            type="button"
            onClick={onCancel}
            className="text-gray-600 dark:text-[var(--text-secondary-dark)] hover:text-gray-900 dark:hover:text-[var(--text-primary-dark)]"
            aria-label="Dokumentation schließen"
          >
            ✕
          </button>
        </div>
        <p className="text-caption text-gray-600 dark:text-[var(--text-secondary-dark)]">
          {patientName}
        </p>
      </div>

      {/* Section Tabs */}
      <div className="sticky top-14 bg-white dark:bg-[var(--surface-raised-dark)] border-b border-gray-200 dark:border-[var(--border-default-dark)] px-4 py-3 flex gap-2 overflow-x-auto z-5">
        {(["sis", "care-plan", "progress"] as const).map((sec) => (
          <button
            type="button"
            key={sec}
            onClick={() => setSection(sec)}
            className={`
              px-3 py-2 text-caption font-medium whitespace-nowrap
              transition-colors border-b-2
              ${
                section === sec
                  ? "border-brand-ink text-brand-ink dark:border-white dark:text-white"
                  : "border-transparent text-gray-600 dark:text-[var(--text-secondary-dark)] hover:text-gray-900 dark:hover:text-[var(--text-primary-dark)]"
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
                className="w-full text-left p-3 rounded-md border border-gray-300 dark:border-[var(--border-default-dark)] hover:bg-gray-50 dark:hover:bg-[var(--surface-raised-dark)] transition-colors"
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
                          : "bg-gray-100 dark:bg-[var(--surface-raised-dark)] hover:bg-primary-100 dark:hover:bg-primary-900 text-gray-900 dark:text-[var(--text-primary-dark)]"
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
                            : "text-gray-600 dark:text-[var(--text-secondary-dark)]"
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
              className="w-full h-48 p-3 border border-gray-300 dark:border-[var(--border-default-dark)] rounded-md bg-white dark:bg-[var(--surface-base-dark)] text-gray-900 dark:text-[var(--text-primary-dark)] placeholder-gray-500 dark:placeholder-[var(--text-secondary-dark)] focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none font-mono text-sm"
            />
            <p className="text-caption text-gray-600 dark:text-[var(--text-secondary-dark)] mt-2">
              {currentContent.length} Zeichen
            </p>
          </CardContent>
        </Card>

        {/* Demenz-Dokumentation */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h2 className="text-h3 font-semibold">Demenz-Dokumentation</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsAiStreaming(true);
                  setAiOutput("");
                  // Simulate streaming
                  const text =
                    "Basierend auf den Beobachtungen zeigt der Klient Anzeichen von Desorientierung in Zeit und Ort. Die Stimmung schwankt zwischen apathisch und leicht reizbar. Empfohlene Maßnahmen: Orientierungshilfen bereitstellen, regelmäßige Berührungen zur Beruhigung, Aktivitäten an den Tagesrhythmus anpassen.";
                  let i = 0;
                  const timer = setInterval(() => {
                    setAiOutput(text.slice(0, i));
                    i += 1;
                    if (i > text.length) {
                      clearInterval(timer);
                      setIsAiStreaming(false);
                    }
                  }, 60);
                }}
                disabled={isAiStreaming}
                className="text-sm"
              >
                KI Generieren
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-body font-medium mb-2">Stimmung</p>
              <MoodStatusPicker value={moodStatus} onChange={setMoodStatus} compact />
            </div>
            <DementiaNoteInput value={dementiaNote} onChange={setDementiaNote} />
          </CardContent>
        </Card>

        {/* AI Streaming Output */}
        {aiOutput && (
          <Card>
            <CardContent>
              <AIStreamingOutput
                content={aiOutput}
                confidence="medium"
                isStreaming={isAiStreaming}
                onStop={() => setIsAiStreaming(false)}
                onRetry={() => {
                  setIsAiStreaming(true);
                  setAiOutput("");
                  const text =
                    "Basierend auf den Beobachtungen zeigt der Klient Anzeichen von Desorientierung in Zeit und Ort. Die Stimmung schwankt zwischen apathisch und leicht reizbar. Empfohlene Maßnahmen: Orientierungshilfen bereitstellen, regelmäßige Berührungen zur Beruhigung, Aktivitäten an den Tagesrhythmus anpassen.";
                  let i = 0;
                  const timer = setInterval(() => {
                    setAiOutput(text.slice(0, i));
                    i += 1;
                    if (i > text.length) {
                      clearInterval(timer);
                      setIsAiStreaming(false);
                    }
                  }, 60);
                }}
                onRephrase={() => {}}
              />
            </CardContent>
          </Card>
        )}

        {/* Voice Input Placeholder */}
        <Card>
          <CardContent className="py-4">
            <button
              type="button"
              className="w-full flex items-center justify-center gap-2 p-3 rounded-md border-2 border-dashed border-gray-300 dark:border-[var(--border-default-dark)] hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-950 transition-colors"
              title="Voice input coming in Phase 2"
            >
              <span className="text-2xl">🎤</span>
              <span className="text-body font-medium text-gray-600 dark:text-[var(--text-secondary-dark)]">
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
