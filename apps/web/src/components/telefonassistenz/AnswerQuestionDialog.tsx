"use client";

import React from "react";
import { useToast } from "@/components/ui/Toaster";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import type { OpenQuestion, KnowledgeEntry, KnowledgeCategory } from "./wissen-types";

const CATEGORY_OPTIONS: KnowledgeCategory[] = [
  "Allgemein",
  "Verordnung",
  "Termin",
  "Abrechnung",
  "Krankmeldung",
  "Sonstiges",
];

interface AnswerQuestionDialogProps {
  question: OpenQuestion;
  onClose: () => void;
  onSaved: (entry: Partial<KnowledgeEntry>) => void;
}

export function AnswerQuestionDialog({ question, onClose, onSaved }: AnswerQuestionDialogProps) {
  const [titel, setTitel] = React.useState(question.frage);
  const [kategorie, setKategorie] = React.useState<KnowledgeCategory>("Allgemein");
  const [gueltigBis, setGueltigBis] = React.useState<Date | null>(null);
  const [wissenseintrag, setWissenseintrag] = React.useState("");
  const [miraCallBack, setMiraCallBack] = React.useState(true);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [showKategorieDropdown, setShowKategorieDropdown] = React.useState(false);

  const [showSourcePopover, setShowSourcePopover] = React.useState(false);
  const [sourceUrl, setSourceUrl] = React.useState("");
  const [sourceText, setSourceText] = React.useState("");
  const [activeSourceType, setActiveSourceType] = React.useState<"url" | "text" | null>(null);

  const toast = useToast();

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!titel.trim()) errs.titel = "Bitte gib einen Titel für die Wissensfrage ein.";
    if (!wissenseintrag.trim())
      errs.wissenseintrag = "Bitte formuliere den Wissenseintrag für Mira.";
    if (gueltigBis) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (gueltigBis < today)
        errs.gueltigBis = "Das Ablaufdatum darf nicht in der Vergangenheit liegen.";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    onSaved({
      titel: titel.trim(),
      kategorie,
      gueltigBis: gueltigBis ? gueltigBis.toISOString().slice(0, 10) : null,
      wissenseintrag: wissenseintrag.trim(),
      quelle: sourceUrl || sourceText || undefined,
    });
    toast.success("Wissenseintrag aus offener Frage erstellt. Frage archiviert.");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div
        className="bg-white rounded-[10px] flex flex-col max-h-[90vh]"
        style={{ width: "960px", maxWidth: "calc(100vw - 32px)" }}
      >
        <div
          className="flex items-center justify-between flex-none"
          style={{ padding: "20px 24px 0" }}
        >
          <h2 className="text-[18px] font-semibold" style={{ color: "#0A0A0F" }}>
            Frage beantworten
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center justify-center rounded-[6px] hover:bg-[#F3F4F6]"
            style={{ width: "36px", height: "36px" }}
            aria-label="Schließen"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="none"
              stroke="#6B7280"
              strokeWidth="1.5"
              strokeLinecap="round"
            >
              <title>Schließen</title>
              <path d="M4 4l10 10M14 4l-10 10" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto" style={{ padding: "16px 24px 20px" }}>
          <div
            className="grid"
            style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: "16px" }}
          >
            <div>
              <label
                htmlFor="aqd-titel"
                className="block text-[13px] font-medium mb-1.5"
                style={{ color: "#374151" }}
              >
                Titel <span style={{ color: "#DC2626" }}>*</span>
              </label>
              <input
                id="aqd-titel"
                value={titel}
                onChange={(e) => setTitel(e.target.value)}
                className="w-full rounded-[6px] border px-[10px] text-[13px] outline-none h-[36px]"
                style={{
                  borderColor: errors.titel ? "#DC2626" : "#D1D5DB",
                  borderWidth: errors.titel ? "2px" : "1px",
                  color: "#0A0A0F",
                }}
                placeholder="Titel der Wissensfrage"
              />
              {errors.titel && (
                <p className="text-[12px] mt-1" style={{ color: "#DC2626" }}>
                  {errors.titel}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="aqd-kategorie"
                className="block text-[13px] font-medium mb-1.5"
                style={{ color: "#374151" }}
              >
                Kategorie
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowKategorieDropdown(!showKategorieDropdown)}
                  className="flex items-center w-full rounded-[6px] border px-[10px] text-[13px] h-[36px] bg-white"
                  style={{ borderColor: "#D1D5DB", color: "#0A0A0F" }}
                >
                  <span className="flex-1 text-left">{kategorie}</span>
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 12 12"
                    fill="none"
                    stroke="#6B7280"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <title>Öffnen</title>
                    <path d="M3 5l3 3 3-3" />
                  </svg>
                </button>
                {showKategorieDropdown && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setShowKategorieDropdown(false)}
                      role="presentation"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          setShowKategorieDropdown(false);
                        }
                      }}
                    />
                    <div
                      className="absolute left-0 z-20 mt-1 w-full border rounded-[8px] bg-white shadow-menu overflow-hidden"
                      style={{ borderColor: "#E5E7EB" }}
                    >
                      {CATEGORY_OPTIONS.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setKategorie(cat);
                            setShowKategorieDropdown(false);
                          }}
                          className="w-full text-left h-[32px] px-[10px] text-[13px] font-medium hover:bg-[#F5F7FA]"
                          style={{ color: "#0A0A0F" }}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div
            className="grid mt-4"
            style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: "16px" }}
          >
            <div>
              <label
                htmlFor="aqd-gueltigBis"
                className="block text-[13px] font-medium mb-1.5"
                style={{ color: "#374151" }}
              >
                Gültig bis
              </label>
              <div id="aqd-gueltigBis">
                <OraiDatePicker
                  value={gueltigBis}
                  onChange={(d) => setGueltigBis(d ?? null)}
                  placeholder="TT.MM.JJJJ"
                  error={errors.gueltigBis}
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="aqd-source"
                className="block text-[13px] font-medium mb-1.5"
                style={{ color: "#374151" }}
              >
                KI-Quellen-Assistent
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowSourcePopover(!showSourcePopover)}
                  className="flex items-center gap-2 w-full rounded-[6px] border px-[10px] text-[13px] h-[36px] bg-white hover:bg-[#F9FAFB]"
                  style={{ borderColor: "#D1D5DB", color: "#6B7280" }}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 14 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <title>Quelle</title>
                    <path d="M11 2H3a1 1 0 00-1 1v8a1 1 0 001 1h8a1 1 0 001-1V3a1 1 0 00-1-1z" />
                    <path d="M4 5h6M4 7.5h6M4 10h3" />
                  </svg>
                  {activeSourceType ? "Quelle hinzugefügt" : "Quelle hinzufügen"}
                </button>
                {showSourcePopover && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => {
                        setShowSourcePopover(false);
                        setActiveSourceType(null);
                      }}
                      role="presentation"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          setShowSourcePopover(false);
                          setActiveSourceType(null);
                        }
                      }}
                    />
                    <div
                      className="absolute left-0 z-20 mt-1 border rounded-[8px] bg-white shadow-menu"
                      style={{ width: "280px", borderColor: "#E5E7EB", padding: "8px" }}
                    >
                      {!activeSourceType ? (
                        <div className="flex flex-col gap-1">
                          {[
                            { key: "url", label: "URL eingeben", icon: <LinkIcon /> },
                            { key: "text", label: "Text einfügen", icon: <TextIcon /> },
                          ].map(({ key, label, icon }) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => setActiveSourceType(key as "url" | "text")}
                              className="flex items-center gap-2 w-full h-[32px] px-[8px] rounded-[4px] text-[13px] font-medium hover:bg-[#F5F7FA]"
                              style={{ color: "#0A0A0F" }}
                            >
                              <span style={{ color: "#6B7280" }}>{icon}</span>
                              {label}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div>
                          {activeSourceType === "url" && (
                            <div className="flex gap-2">
                              <input
                                value={sourceUrl}
                                onChange={(e) => setSourceUrl(e.target.value)}
                                className="flex-1 rounded-[4px] border px-[8px] text-[12px] h-[28px]"
                                style={{ borderColor: "#D1D5DB" }}
                                placeholder="https://..."
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setShowSourcePopover(false);
                                  setActiveSourceType(null);
                                }}
                                className="h-[28px] px-2 rounded-[4px] text-[12px] font-medium"
                                style={{ background: "#0A0A0F", color: "#FFFFFF" }}
                              >
                                Hinzufügen
                              </button>
                            </div>
                          )}
                          {activeSourceType === "text" && (
                            <div className="flex gap-2">
                              <input
                                value={sourceText}
                                onChange={(e) => setSourceText(e.target.value)}
                                className="flex-1 rounded-[4px] border px-[8px] text-[12px] h-[28px]"
                                style={{ borderColor: "#D1D5DB" }}
                                placeholder="Text..."
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setShowSourcePopover(false);
                                  setActiveSourceType(null);
                                }}
                                className="h-[28px] px-2 rounded-[4px] text-[12px] font-medium"
                                style={{ background: "#0A0A0F", color: "#FFFFFF" }}
                              >
                                Hinzufügen
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                      <p className="text-[11px] mt-2" style={{ color: "#9CA3AF" }}>
                        Quelle wird nicht gespeichert
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor="aqd-wissenseintrag"
              className="block text-[13px] font-medium mb-1.5"
              style={{ color: "#374151" }}
            >
              Wissenseintrag <span style={{ color: "#DC2626" }}>*</span>
            </label>
            <textarea
              id="aqd-wissenseintrag"
              value={wissenseintrag}
              onChange={(e) => setWissenseintrag(e.target.value)}
              rows={5}
              className="w-full rounded-[6px] border px-[10px] py-[8px] text-[13px] outline-none resize-none"
              style={{
                borderColor: errors.wissenseintrag ? "#DC2626" : "#D1D5DB",
                borderWidth: errors.wissenseintrag ? "2px" : "1px",
                color: "#0A0A0F",
              }}
              placeholder="Grundlage für Miras Antwort am Telefon – kurz, in ganzen Sätzen."
            />
            {errors.wissenseintrag && (
              <p className="text-[12px] mt-1" style={{ color: "#DC2626" }}>
                {errors.wissenseintrag}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 mt-4">
            <button
              type="button"
              role="switch"
              aria-checked={miraCallBack}
              onClick={() => setMiraCallBack(!miraCallBack)}
              className="relative flex-none rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] focus-visible:ring-offset-2"
              style={{
                width: "36px",
                height: "20px",
                background: miraCallBack ? "#0A0A0F" : "#D1D5DB",
                transition: "background-color 200ms",
              }}
            >
              <span
                className="absolute block rounded-full bg-white transition-transform"
                style={{
                  width: "16px",
                  height: "16px",
                  top: "2px",
                  left: "2px",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.25)",
                  transform: miraCallBack ? "translateX(16px)" : "translateX(0)",
                  transition: "transform 200ms",
                }}
              />
            </button>
            <span className="text-[13px]" style={{ color: "#374151" }}>
              Mira ruft die {question.haeufigkeit} Anrufer:innen zurück
            </span>
          </div>
        </div>

        <div
          className="flex items-center justify-end gap-3 flex-none"
          style={{ padding: "16px 24px", borderTop: "1px solid #F3F4F6" }}
        >
          <button
            type="button"
            onClick={onClose}
            className="h-[36px] px-[16px] rounded-[6px] text-[13px] font-semibold border bg-white"
            style={{ borderColor: "#D1D5DB", color: "#374151" }}
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="h-[36px] px-[16px] rounded-[6px] text-[13px] font-semibold"
            style={{ background: "#0A0A0F", color: "#FFFFFF" }}
          >
            Speichern
          </button>
        </div>
      </div>
    </div>
  );
}

function LinkIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <title>URL</title>
      <path d="M7 1l3 3-3 3M10 4H4a3 3 0 000 6h1" />
    </svg>
  );
}

function TextIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <title>Text</title>
      <path d="M11 2H3a1 1 0 00-1 1v8a1 1 0 001 1h8a1 1 0 001-1V3a1 1 0 00-1-1z" />
      <path d="M4 5h6M4 7.5h6M4 10h3" />
    </svg>
  );
}
