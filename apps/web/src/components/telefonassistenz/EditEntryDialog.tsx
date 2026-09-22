"use client";

import React from "react";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import { X, AlertTriangle, ChevronDown } from "lucide-react";
import { showTelephoneToast } from "./TelephoneToast";
import { WissenStatusPill } from "./WissenStatusPill";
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
    showTelephoneToast({ message: "Wissenseintrag gespeichert.", type: "mechanical" });
  };

  const handleDeactivate = () => {
    onSaved({ status: "deaktiviert" });
    showTelephoneToast({ message: "Wissenseintrag deaktiviert.", type: "mechanical" });
  };

  return (
    <div
      className="fixed inset-0 z-50 md:flex md:items-center md:justify-center bg-black/30 max-md:bg-black/50"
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
        className="hidden md:flex bg-white rounded-[10px] flex-col max-h-[90vh]"
        style={{ width: "640px", maxWidth: "calc(100vw - 32px)" }}
        // biome-ignore lint/a11y/useSemanticElements: custom dialog needs div for flex layout
        role="dialog"
        aria-modal="true"
        aria-label={isEdit ? "Eintrag bearbeiten" : "Eintrag anlegen"}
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
            <X className="w-[18px] h-[18px]" style={{ color: "#6B7280" }} strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto" style={{ padding: "16px 24px 20px" }}>
          {/* Status + Metadata (6h) */}
          {isEdit && entry && (
            <div
              className="flex items-center gap-3 mb-4 px-[14px] py-[10px] rounded-[8px]"
              style={{ background: "#F9FAFB", border: "1px solid #F3F4F6" }}
            >
              <WissenStatusPill status={entry.status} />
              <span className="text-[12px]" style={{ color: "#6B7280" }}>
                Erstellt am {new Date(entry.createdAt).toLocaleDateString("de-DE")}
              </span>
              {entry.gueltigBis && (
                <span className="text-[12px] tabular-nums" style={{ color: "#6B7280" }}>
                  G&uuml;ltig bis {new Date(entry.gueltigBis).toLocaleDateString("de-DE")}
                </span>
              )}
            </div>
          )}

          {hasExpiryWarning && (
            <div
              className="flex items-start gap-2.5 rounded-[6px] p-[10px_14px] mb-4 border"
              style={{ background: "#FFFBEB", borderColor: "#FDE68A" }}
            >
              <AlertTriangle
                className="w-4 h-4 flex-none mt-0.5"
                style={{ color: "#D97706" }}
                strokeWidth={1.5}
              />
              <div className="flex-1">
                <p className="text-[12px] leading-[1.4]" style={{ color: "#92400E" }}>
                  F&uuml;r diesen Eintrag wurde ein Ablaufdatum gesetzt. Nach Ablauf wird er
                  automatisch deaktiviert.
                </p>
                {entry?.gueltigBis &&
                  (() => {
                    const daysLeft = Math.ceil(
                      (new Date(entry.gueltigBis).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                    );
                    return daysLeft > 0 && daysLeft <= 30 ? (
                      <p className="text-[12px] font-semibold mt-1" style={{ color: "#92400E" }}>
                        Noch {daysLeft} Tag{daysLeft !== 1 ? "e" : ""} verbleibend.
                      </p>
                    ) : null;
                  })()}
              </div>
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
      {/* Mobile bottom sheet */}
      <div
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 flex flex-col bg-white"
        style={{ borderRadius: "12px 12px 0 0", maxHeight: "calc(100vh - 32px)" }}
        // biome-ignore lint/a11y/useSemanticElements: bottom-sheet needs div for fixed pos + rounded top
        role="dialog"
        aria-modal="true"
        aria-label={isEdit ? "Eintrag bearbeiten" : "Eintrag anlegen"}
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
            {isEdit ? "Eintrag bearbeiten" : "Eintrag anlegen"}
          </h2>

          {/* Status + Metadata (6h) — mobile */}
          {isEdit && entry && (
            <div
              className="flex items-center gap-3 mb-4 px-[14px] py-[10px] rounded-[8px]"
              style={{ background: "#F9FAFB", border: "1px solid #F3F4F6" }}
            >
              <WissenStatusPill status={entry.status} />
              <span className="text-[12px]" style={{ color: "#6B7280" }}>
                Erstellt am {new Date(entry.createdAt).toLocaleDateString("de-DE")}
              </span>
              {entry.gueltigBis && (
                <span className="text-[12px] tabular-nums" style={{ color: "#6B7280" }}>
                  G&uuml;ltig bis {new Date(entry.gueltigBis).toLocaleDateString("de-DE")}
                </span>
              )}
            </div>
          )}

          {hasExpiryWarning && (
            <div
              className="flex items-start gap-2.5 rounded-[6px] p-[10px_14px] mb-4 border"
              style={{ background: "#FFFBEB", borderColor: "#FDE68A" }}
            >
              <AlertTriangle
                className="w-4 h-4 flex-none mt-0.5"
                style={{ color: "#D97706" }}
                strokeWidth={1.5}
              />
              <div className="flex-1">
                <p className="text-[12px] leading-[1.4]" style={{ color: "#92400E" }}>
                  F&uuml;r diesen Eintrag wurde ein Ablaufdatum gesetzt. Nach Ablauf wird er
                  automatisch deaktiviert.
                </p>
                {entry?.gueltigBis &&
                  (() => {
                    const daysLeft = Math.ceil(
                      (new Date(entry.gueltigBis).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                    );
                    return daysLeft > 0 && daysLeft <= 30 ? (
                      <p className="text-[12px] font-semibold mt-1" style={{ color: "#92400E" }}>
                        Noch {daysLeft} Tag{daysLeft !== 1 ? "e" : ""} verbleibend.
                      </p>
                    ) : null;
                  })()}
              </div>
            </div>
          )}
          <div
            className="grid max-md:grid-cols-1"
            style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: "16px" }}
          >
            <div>
              <label
                htmlFor="eed-titel-mobile"
                className="block text-[13px] font-medium mb-1.5"
                style={{ color: "#374151" }}
              >
                Titel <span style={{ color: "#DC2626" }}>*</span>
              </label>
              <input
                id="eed-titel-mobile"
                value={titel}
                onChange={(e) => setTitel(e.target.value)}
                className="w-full rounded-[6px] border px-[10px] text-[13px] outline-none max-md:h-[44px] h-[36px]"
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
                htmlFor="eed-kategorie-mobile"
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
                htmlFor="eed-gueltigBis-mobile"
                className="block text-[13px] font-medium mb-1.5"
                style={{ color: "#374151" }}
              >
                Gültig bis
              </label>
              <div id="eed-gueltigBis-mobile">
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
                htmlFor="eed-quelle-mobile"
                className="block text-[13px] font-medium mb-1.5"
                style={{ color: "#374151" }}
              >
                Quelle (optional)
              </label>
              <input
                id="eed-quelle-mobile"
                value={quelle}
                onChange={(e) => setQuelle(e.target.value)}
                className="w-full rounded-[6px] border px-[10px] text-[13px] max-md:h-[44px] h-[36px] outline-none"
                style={{ borderColor: "#D1D5DB", color: "#0A0A0F" }}
                placeholder="z. B. Richtlinie, Schulung"
              />
            </div>
          </div>
          <div className="mt-4">
            <label
              htmlFor="eed-wissenseintrag-mobile"
              className="block text-[13px] font-medium mb-1.5"
              style={{ color: "#374151" }}
            >
              Wissenseintrag <span style={{ color: "#DC2626" }}>*</span>
            </label>
            <textarea
              id="eed-wissenseintrag-mobile"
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
          className="flex-none grid grid-cols-2 gap-3 px-4 py-3"
          style={{ borderTop: "1px solid #F3F4F6" }}
        >
          {isEdit && entry?.status === "aktiv" ? (
            <button
              type="button"
              onClick={handleDeactivate}
              className="h-[44px] px-[16px] rounded-[6px] text-[13px] font-medium border bg-white"
              style={{ borderColor: "#D1D5DB", color: "#6B7280" }}
            >
              Deaktivieren
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="h-[44px] px-[16px] rounded-[6px] text-[13px] font-semibold border bg-white"
              style={{ borderColor: "#D1D5DB", color: "#374151" }}
            >
              Abbrechen
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            className="h-[44px] px-[16px] rounded-[6px] text-[13px] font-semibold"
            style={{ background: "#0A0A0F", color: "#FFFFFF" }}
          >
            Speichern
          </button>
        </div>
      </div>
    </div>
  );
}
