"use client";

import React from "react";
import { useToast } from "@/components/ui/Toaster";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import type { KnowledgeEntry, KnowledgeCategory } from "./wissen-types";

const CATEGORY_OPTIONS: KnowledgeCategory[] = [
  "Allgemein",
  "Verordnung",
  "Termin",
  "Abrechnung",
  "Krankmeldung",
  "Sonstiges",
];

interface EditEntryDialogProps {
  entry: KnowledgeEntry | null;
  onClose: () => void;
  onSaved: (entry: Partial<KnowledgeEntry>) => void;
}

export function EditEntryDialog({ entry, onClose, onSaved }: EditEntryDialogProps) {
  const isEdit = !!entry;
  const [titel, setTitel] = React.useState(entry?.titel ?? "");
  const [kategorie, setKategorie] = React.useState<KnowledgeCategory>(
    entry?.kategorie ?? "Allgemein"
  );
  const [gueltigBis, setGueltigBis] = React.useState<Date | null>(
    entry?.gueltigBis ? new Date(`${entry.gueltigBis}T00:00:00`) : null
  );
  const [wissenseintrag, setWissenseintrag] = React.useState(entry?.wissenseintrag ?? "");
  const [quelle, setQuelle] = React.useState(entry?.quelle ?? "");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [showKategorieDropdown, setShowKategorieDropdown] = React.useState(false);
  const toast = useToast();

  const hasExpiryWarning = gueltigBis !== null;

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

  const handleSave = () => {
    if (!validate()) return;
    onSaved({
      titel: titel.trim(),
      kategorie,
      gueltigBis: gueltigBis ? gueltigBis.toISOString().slice(0, 10) : null,
      wissenseintrag: wissenseintrag.trim(),
      quelle: quelle.trim() || undefined,
    });
    toast.success("Wissenseintrag gespeichert.");
  };

  const handleDeactivate = () => {
    onSaved({ status: "deaktiviert" });
    toast.success("Wissenseintrag deaktiviert.");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div
        className="bg-white rounded-[10px] flex flex-col max-h-[90vh]"
        style={{ width: "640px", maxWidth: "calc(100vw - 32px)" }}
      >
        <div
          className="flex items-center justify-between flex-none"
          style={{ padding: "20px 24px 0" }}
        >
          <h2 className="text-[18px] font-semibold" style={{ color: "#0A0A0F" }}>
            {isEdit ? "Eintrag bearbeiten" : "Eintrag anlegen"}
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
          {hasExpiryWarning && (
            <div
              className="flex items-start gap-2.5 rounded-[6px] p-[10px_14px] mb-4 border"
              style={{ background: "#FFFBEB", borderColor: "#FDE68A" }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="flex-none mt-0.5"
                aria-hidden="true"
              >
                <title>Ablaufwarnung</title>
                <path d="M8 1L1 15h14L8 1z" />
                <path d="M8 6v3" />
                <circle cx="8" cy="11.5" r="0.5" fill="#D97706" stroke="none" />
              </svg>
              <p className="text-[12px] leading-[1.4]" style={{ color: "#92400E" }}>
                Für diesen Eintrag wurde ein Ablaufdatum gesetzt. Nach Ablauf wird er automatisch
                deaktiviert.
              </p>
            </div>
          )}

          <div
            className="grid"
            style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: "16px" }}
          >
            <div>
              <label
                htmlFor="eed-titel"
                className="block text-[13px] font-medium mb-1.5"
                style={{ color: "#374151" }}
              >
                Titel <span style={{ color: "#DC2626" }}>*</span>
              </label>
              <input
                id="eed-titel"
                value={titel}
                onChange={(e) => setTitel(e.target.value)}
                className="w-full rounded-[6px] border px-[10px] text-[13px] outline-none h-[36px]"
                style={{
                  borderColor: errors.titel ? "#DC2626" : "#D1D5DB",
                  borderWidth: errors.titel ? "2px" : "1px",
                  color: "#0A0A0F",
                }}
                placeholder="Titel des Wissenseintrags"
              />
              {errors.titel && (
                <p className="text-[12px] mt-1" style={{ color: "#DC2626" }}>
                  {errors.titel}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="eed-kategorie"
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
                htmlFor="eed-gueltigBis"
                className="block text-[13px] font-medium mb-1.5"
                style={{ color: "#374151" }}
              >
                Gültig bis
              </label>
              <div id="eed-gueltigBis">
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
                htmlFor="eed-quelle"
                className="block text-[13px] font-medium mb-1.5"
                style={{ color: "#374151" }}
              >
                Quelle (optional)
              </label>
              <input
                id="eed-quelle"
                value={quelle}
                onChange={(e) => setQuelle(e.target.value)}
                className="w-full rounded-[6px] border px-[10px] text-[13px] h-[36px] outline-none"
                style={{ borderColor: "#D1D5DB", color: "#0A0A0F" }}
                placeholder="z. B. Richtlinie, Schulung"
              />
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor="eed-wissenseintrag"
              className="block text-[13px] font-medium mb-1.5"
              style={{ color: "#374151" }}
            >
              Wissenseintrag <span style={{ color: "#DC2626" }}>*</span>
            </label>
            <textarea
              id="eed-wissenseintrag"
              value={wissenseintrag}
              onChange={(e) => setWissenseintrag(e.target.value)}
              rows={5}
              className="w-full rounded-[6px] border px-[10px] py-[8px] text-[13px] outline-none resize-none"
              style={{
                borderColor: errors.wissenseintrag ? "#DC2626" : "#D1D5DB",
                borderWidth: errors.wissenseintrag ? "2px" : "1px",
                color: "#0A0A0F",
              }}
              placeholder="Grundlage für Miras Antwort am Telefon."
            />
            {errors.wissenseintrag && (
              <p className="text-[12px] mt-1" style={{ color: "#DC2626" }}>
                {errors.wissenseintrag}
              </p>
            )}
          </div>
        </div>

        <div
          className="flex items-center justify-between flex-none"
          style={{ padding: "16px 24px", borderTop: "1px solid #F3F4F6" }}
        >
          {isEdit && entry?.status === "aktiv" ? (
            <button
              type="button"
              onClick={handleDeactivate}
              className="h-[36px] px-[16px] rounded-[6px] text-[13px] font-medium"
              style={{ color: "#6B7280" }}
            >
              Deaktivieren
            </button>
          ) : (
            <div />
          )}
          <div className="flex items-center gap-3">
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
              onClick={handleSave}
              className="h-[36px] px-[16px] rounded-[6px] text-[13px] font-semibold"
              style={{ background: "#0A0A0F", color: "#FFFFFF" }}
            >
              Speichern
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
