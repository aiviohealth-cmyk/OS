"use client";

import React from "react";
import { createPortal } from "react-dom";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import {
  X,
  ChevronDown,
  FileText,
  Link as LinkIcon,
  AlignLeft,
  Upload,
  ClipboardPaste,
} from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { showTelephoneToast, Check } from "./TelephoneToast";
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

  const questionTicketChips: { label: string; variant: "default" | "warning" | "success" }[] = [
    { label: `${question.haeufigkeit}x gestellt`, variant: "default" },
    {
      label: question.status === "offen" ? "Offen" : "Beantwortet",
      variant: question.status === "offen" ? "warning" : "success",
    },
  ];

  const [showSourcePopover, setShowSourcePopover] = React.useState(false);
  const [sourceUrl, setSourceUrl] = React.useState("");
  const [sourceText, setSourceText] = React.useState("");
  const [sourceFile, setSourceFile] = React.useState<File | null>(null);
  const [activeSourceType, setActiveSourceType] = React.useState<"file" | "url" | "text" | null>(
    null
  );

  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  if (!mounted) return null;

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
      quelle: sourceFile?.name || sourceUrl || sourceText || undefined,
    });
    showTelephoneToast({
      message: `Wissenseintrag "${titel.trim()}" gespeichert. Mira ruft die ${question.haeufigkeit} Anrufer:innen zurück.`,
      type: miraCallBack ? "folgeschritt" : "mechanical",
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 md:flex md:items-center md:justify-center"
      style={{ background: "rgba(10,10,15,.4)" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
      role="presentation"
    >
      {/* Desktop centered modal */}
      <div
        className="hidden md:flex bg-white flex-col max-h-[90vh]"
        style={{
          width: "960px",
          maxWidth: "calc(100vw - 32px)",
          borderRadius: "16px",
          boxShadow: "0 12px 32px rgba(10,10,15,.16)",
        }}
        // biome-ignore lint/a11y/useSemanticElements: custom dialog needs div for flex layout
        role="dialog"
        aria-modal="true"
        aria-label="Frage beantworten"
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
            <X className="w-[18px] h-[18px]" style={{ color: "#6B7280" }} strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto" style={{ padding: "16px 24px 20px" }}>
          {/* Question context box */}
          <div
            className="flex items-start gap-3 rounded-[8px] p-[12px_14px] mb-4 border"
            style={{ background: "#F5F7FA", borderColor: "#E5E7EB" }}
          >
            <AiStripInline />
            <div className="flex-1 min-w-0">
              <span
                className="text-[11px] font-semibold uppercase tracking-[0.14em]"
                style={{ color: "#6B7280" }}
              >
                FRAGE AUS TICKET {question.vonTicket || ""}
              </span>
              <p className="text-[14px] font-semibold mt-1" style={{ color: "#374151" }}>
                {question.frage}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                {questionTicketChips.map((chip) => (
                  <span
                    key={chip.label}
                    className="inline-flex items-center h-[22px] px-[6px] rounded-[4px] text-[11px] font-medium"
                    style={{
                      background:
                        chip.variant === "warning"
                          ? "#FEF3C7"
                          : chip.variant === "success"
                            ? "#D1FAE5"
                            : "#F3F4F6",
                      color:
                        chip.variant === "warning"
                          ? "#92400E"
                          : chip.variant === "success"
                            ? "#065F46"
                            : "#374151",
                    }}
                  >
                    {chip.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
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
                  <ChevronDown className="w-3 h-3" style={{ color: "#6B7280" }} strokeWidth={1.5} />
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
              <p className="text-[12px] mt-1" style={{ color: "#6B7280" }}>
                Leer = unbegrenzt. Danach wird der Eintrag automatisch deaktiviert.
              </p>
            </div>
            <div>
              <label
                htmlFor="aqd-quelle"
                className="block text-[13px] font-medium mb-1.5"
                style={{ color: "#374151" }}
              >
                Quelle (optional)
              </label>
              <input
                id="aqd-quelle"
                value={sourceUrl || sourceText || sourceFile?.name || ""}
                onChange={(e) => setSourceUrl(e.target.value)}
                className="w-full rounded-[6px] border px-[10px] text-[13px] h-[36px] outline-none"
                style={{ borderColor: "#D1D5DB", color: "#0A0A0F" }}
                placeholder="z. B. Kooperationsvertrag St. Anna"
              />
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

          {/* KI-Quellen-Assistent */}
          <div className="mt-4">
            <p className="text-[13px] font-medium mb-1.5" style={{ color: "#374151" }}>
              KI-Quellen-Assistent
            </p>
            <AiAssistPopover
              sourceFile={sourceFile}
              sourceUrl={sourceUrl}
              sourceText={sourceText}
              activeSourceType={activeSourceType}
              setActiveSourceType={setActiveSourceType}
              setShowSourcePopover={setShowSourcePopover}
              showSourcePopover={showSourcePopover}
              setSourceFile={setSourceFile}
              setSourceUrl={setSourceUrl}
              setSourceText={setSourceText}
            />
          </div>

          <div
            className="flex items-center gap-3 mt-4 rounded-[8px] p-[10px_14px] border"
            style={{ borderColor: "#E5E7EB" }}
          >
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
            <div className="flex flex-col">
              <span className="text-[13px]" style={{ color: "#374151" }}>
                Mira ruft die {question.haeufigkeit} Anrufer:innen zurück
              </span>
              <span className="text-[12px]" style={{ color: "#6B7280" }}>
                innerhalb des Rückruf-Zeitfensters (09–17 Uhr, werktags)
              </span>
            </div>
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
            className="inline-flex items-center gap-1.5 h-[36px] px-[16px] rounded-[6px] text-[13px] font-semibold"
            style={{ background: "#0A0A0F", color: "#FFFFFF" }}
          >
            <Check className="w-4 h-4" strokeWidth={2} />
            Eintrag anlegen
          </button>
        </div>
      </div>
      <div
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 flex flex-col bg-white"
        style={{ borderRadius: "12px 12px 0 0", maxHeight: "calc(100vh - 32px)" }}
        // biome-ignore lint/a11y/useSemanticElements: bottom-sheet needs div for fixed pos + rounded top
        role="dialog"
        aria-modal="true"
        aria-label="Frage beantworten"
      >
        <div className="flex items-center justify-between flex-none pt-5 px-4">
          <div className="flex flex-col gap-1">
            <div className="mx-auto w-9 h-1 rounded-full bg-[#D1D5DB]" />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center justify-center rounded-[6px]"
            style={{ width: "44px", height: "44px" }}
            aria-label="Schließen"
          >
            <X className="w-[18px] h-[18px]" style={{ color: "#6B7280" }} strokeWidth={1.5} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          <h2 className="text-[18px] font-semibold mb-4" style={{ color: "#0A0A0F" }}>
            Frage beantworten
          </h2>
          {/* Question context box mobile */}
          <div
            className="flex items-start gap-3 rounded-[8px] p-[12px_14px] mb-4 border"
            style={{ background: "#F5F7FA", borderColor: "#E5E7EB" }}
          >
            <AiStripInline />
            <div className="flex-1 min-w-0">
              <span
                className="text-[11px] font-semibold uppercase tracking-[0.14em]"
                style={{ color: "#6B7280" }}
              >
                FRAGE AUS TICKET {question.vonTicket || ""}
              </span>
              <p className="text-[14px] font-semibold mt-1" style={{ color: "#374151" }}>
                {question.frage}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                {questionTicketChips.map((chip) => (
                  <span
                    key={chip.label}
                    className="inline-flex items-center h-[22px] px-[6px] rounded-[4px] text-[11px] font-medium"
                    style={{
                      background:
                        chip.variant === "warning"
                          ? "#FEF3C7"
                          : chip.variant === "success"
                            ? "#D1FAE5"
                            : "#F3F4F6",
                      color:
                        chip.variant === "warning"
                          ? "#92400E"
                          : chip.variant === "success"
                            ? "#065F46"
                            : "#374151",
                    }}
                  >
                    {chip.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div
            className="grid max-md:grid-cols-1"
            style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: "16px" }}
          >
            <div>
              <label
                htmlFor="aqd-titel-mobile"
                className="block text-[13px] font-medium mb-1.5"
                style={{ color: "#374151" }}
              >
                Titel <span style={{ color: "#DC2626" }}>*</span>
              </label>
              <input
                id="aqd-titel-mobile"
                value={titel}
                onChange={(e) => setTitel(e.target.value)}
                className="w-full rounded-[6px] border px-[10px] text-[13px] outline-none max-md:h-[44px] h-[36px]"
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
                htmlFor="aqd-kategorie-mobile"
                className="block text-[13px] font-medium mb-1.5"
                style={{ color: "#374151" }}
              >
                Kategorie
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowKategorieDropdown(!showKategorieDropdown)}
                  className="flex items-center w-full rounded-[6px] border px-[10px] text-[13px] max-md:h-[44px] h-[36px] bg-white"
                  style={{ borderColor: "#D1D5DB", color: "#0A0A0F" }}
                >
                  <span className="flex-1 text-left">{kategorie}</span>
                  <ChevronDown className="w-3 h-3" style={{ color: "#6B7280" }} strokeWidth={1.5} />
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
                          className="w-full text-left h-[44px] px-[10px] text-[13px] font-medium hover:bg-[#F5F7FA]"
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
            className="grid mt-4 max-md:grid-cols-1"
            style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: "16px" }}
          >
            <div>
              <label
                htmlFor="aqd-gueltigBis-mobile"
                className="block text-[13px] font-medium mb-1.5"
                style={{ color: "#374151" }}
              >
                Gültig bis
              </label>
              <div id="aqd-gueltigBis-mobile">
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
                htmlFor="aqd-source-mobile"
                className="block text-[13px] font-medium mb-1.5"
                style={{ color: "#374151" }}
              >
                KI-Quellen-Assistent
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowSourcePopover(!showSourcePopover)}
                  className="flex items-center gap-2 w-full rounded-[6px] border px-[10px] text-[13px] max-md:h-[44px] h-[36px] bg-white hover:bg-[#F9FAFB]"
                  style={{ borderColor: "#D1D5DB", color: "#6B7280" }}
                >
                  <FileText className="w-[14px] h-[14px]" strokeWidth={1.5} />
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
                            { key: "file", label: "Datei hochladen", icon: <InlineUploadIcon /> },
                            { key: "url", label: "URL eingeben", icon: <InlineLinkIcon /> },
                            { key: "text", label: "Text einfügen", icon: <InlineTextIcon /> },
                          ].map(({ key, label, icon }) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => setActiveSourceType(key as "file" | "url" | "text")}
                              className="flex items-center gap-2 w-full h-[44px] px-[8px] rounded-[4px] text-[13px] font-medium hover:bg-[#F5F7FA]"
                              style={{ color: "#0A0A0F" }}
                            >
                              <span style={{ color: "#6B7280" }}>{icon}</span>
                              {label}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div>
                          {activeSourceType === "file" && (
                            <div className="flex flex-col gap-2">
                              <label
                                className="flex items-center justify-center gap-2 h-[60px] rounded-[6px] border-2 border-dashed cursor-pointer hover:bg-[#F9FAFB]"
                                style={{ borderColor: "#D1D5DB" }}
                              >
                                <Upload
                                  className="w-4 h-4"
                                  style={{ color: "#6B7280" }}
                                  strokeWidth={1.5}
                                />
                                <span className="text-[12px]" style={{ color: "#6B7280" }}>
                                  {sourceFile
                                    ? sourceFile.name
                                    : "Datei auswählen oder hierher ziehen"}
                                </span>
                                <input
                                  type="file"
                                  className="sr-only"
                                  accept=".pdf,.doc,.docx,.txt"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      setSourceFile(file);
                                      setShowSourcePopover(false);
                                      setActiveSourceType(null);
                                    }
                                  }}
                                />
                              </label>
                            </div>
                          )}
                          {activeSourceType === "url" && (
                            <div className="flex gap-2">
                              <input
                                value={sourceUrl}
                                onChange={(e) => {
                                  setSourceUrl(e.target.value);
                                  setSourceFile(null);
                                }}
                                className="flex-1 rounded-[4px] border px-[8px] text-[12px] h-[44px]"
                                style={{ borderColor: "#D1D5DB" }}
                                placeholder="https://..."
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setShowSourcePopover(false);
                                  setActiveSourceType(null);
                                }}
                                className="h-[44px] px-2 rounded-[4px] text-[12px] font-medium"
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
                                onChange={(e) => {
                                  setSourceText(e.target.value);
                                  setSourceFile(null);
                                }}
                                className="flex-1 rounded-[4px] border px-[8px] text-[12px] h-[44px]"
                                style={{ borderColor: "#D1D5DB" }}
                                placeholder="Text..."
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setShowSourcePopover(false);
                                  setActiveSourceType(null);
                                }}
                                className="h-[44px] px-2 rounded-[4px] text-[12px] font-medium"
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
              htmlFor="aqd-wissenseintrag-mobile"
              className="block text-[13px] font-medium mb-1.5"
              style={{ color: "#374151" }}
            >
              Wissenseintrag <span style={{ color: "#DC2626" }}>*</span>
            </label>
            <textarea
              id="aqd-wissenseintrag-mobile"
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
          <div
            className="flex items-center gap-3 mt-4 rounded-[8px] p-[10px_14px] border"
            style={{ borderColor: "#E5E7EB" }}
          >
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
            <div className="flex flex-col">
              <span className="text-[13px]" style={{ color: "#374151" }}>
                Mira ruft die {question.haeufigkeit} Anrufer:innen zurück
              </span>
              <span className="text-[12px]" style={{ color: "#6B7280" }}>
                innerhalb des Rückruf-Zeitfensters (09–17 Uhr, werktags)
              </span>
            </div>
          </div>
        </div>
        <div
          className="flex-none grid grid-cols-2 gap-3 px-4 py-3"
          style={{ borderTop: "1px solid #F3F4F6" }}
        >
          <button
            type="button"
            onClick={onClose}
            className="h-[44px] px-[16px] rounded-[6px] text-[13px] font-semibold border bg-white"
            style={{ borderColor: "#D1D5DB", color: "#374151" }}
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="inline-flex items-center gap-1.5 h-[44px] px-[16px] rounded-[6px] text-[13px] font-semibold"
            style={{ background: "#0A0A0F", color: "#FFFFFF" }}
          >
            <Check className="w-4 h-4" strokeWidth={2} />
            Anlegen
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function AiStripInline() {
  return (
    <span
      className="flex-none w-[3px] h-[18px] rounded-[2px]"
      style={{
        background:
          "linear-gradient(180deg, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)",
        opacity: 0.6,
      }}
      aria-hidden="true"
    />
  );
}

function AiAssistPopover({
  sourceFile,
  sourceUrl,
  sourceText,
  activeSourceType,
  setActiveSourceType,
  setShowSourcePopover,
  showSourcePopover,
  setSourceFile,
  setSourceUrl,
  setSourceText,
}: {
  sourceFile: File | null;
  sourceUrl: string;
  sourceText: string;
  activeSourceType: "file" | "url" | "text" | null;
  setActiveSourceType: (v: "file" | "url" | "text" | null) => void;
  setShowSourcePopover: (v: boolean) => void;
  showSourcePopover: boolean;
  setSourceFile: (v: File | null) => void;
  setSourceUrl: (v: string) => void;
  setSourceText: (v: string) => void;
}) {
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setShowSourcePopover(!showSourcePopover)}
        className="flex items-center gap-2 w-full rounded-[6px] border px-[10px] text-[13px] h-[36px] bg-white hover:bg-[#F9FAFB]"
        style={{ borderColor: "#D1D5DB", color: "#6B7280" }}
      >
        <FileText className="w-[14px] h-[14px]" strokeWidth={1.5} />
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
                  { key: "file", label: "Datei hochladen", icon: <InlineUploadIcon /> },
                  { key: "url", label: "URL eingeben", icon: <InlineLinkIcon /> },
                  { key: "text", label: "Text einfügen", icon: <InlineTextIcon /> },
                ].map(({ key, label, icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveSourceType(key as "file" | "url" | "text")}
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
                {activeSourceType === "file" && (
                  <div className="flex flex-col gap-2">
                    <label
                      className="flex items-center justify-center gap-2 h-[60px] rounded-[6px] border-2 border-dashed cursor-pointer hover:bg-[#F9FAFB]"
                      style={{ borderColor: "#D1D5DB" }}
                    >
                      <Upload className="w-4 h-4" style={{ color: "#6B7280" }} strokeWidth={1.5} />
                      <span className="text-[12px]" style={{ color: "#6B7280" }}>
                        {sourceFile ? sourceFile.name : "Datei auswählen oder hierher ziehen"}
                      </span>
                      <input
                        type="file"
                        className="sr-only"
                        accept=".pdf,.doc,.docx,.txt"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setSourceFile(file);
                            setShowSourcePopover(false);
                            setActiveSourceType(null);
                          }
                        }}
                      />
                    </label>
                  </div>
                )}
                {activeSourceType === "url" && (
                  <div className="flex gap-2">
                    <input
                      value={sourceUrl}
                      onChange={(e) => {
                        setSourceUrl(e.target.value);
                        setSourceFile(null);
                      }}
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
                      onChange={(e) => {
                        setSourceText(e.target.value);
                        setSourceFile(null);
                      }}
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
  );
}

function InlineLinkIcon() {
  return <LinkIcon className="w-[14px] h-[14px]" strokeWidth={1.5} />;
}

function InlineTextIcon() {
  return <AlignLeft className="w-[14px] h-[14px]" strokeWidth={1.5} />;
}

function InlineUploadIcon() {
  return <Upload className="w-[14px] h-[14px]" strokeWidth={1.5} />;
}
