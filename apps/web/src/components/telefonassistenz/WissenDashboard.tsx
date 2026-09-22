"use client";

import React from "react";
import { EmptyState, type EmptyStateProps } from "@/components/ui/EmptyState";
import { ContextMenu } from "@/components/ui/ContextMenu";
import {
  HelpCircle,
  Book,
  Pencil,
  RotateCcw,
  XCircle,
  ChevronRight,
  ChevronDown,
  Plus,
} from "lucide-react";
import { WissenStatusPill } from "./WissenStatusPill";
import type {
  OpenQuestion,
  KnowledgeEntry,
  KnowledgeEntryStatus,
  KnowledgeCategory,
} from "./wissen-types";
import { MOCK_OPEN_QUESTIONS, MOCK_KNOWLEDGE_ENTRIES } from "./wissen-mock-data";
import { AnswerQuestionDialog } from "./AnswerQuestionDialog";
import { EditEntryDialog } from "./EditEntryDialog";

const CATEGORY_LABELS: Record<KnowledgeCategory, string> = {
  Allgemein: "Allgemein",
  Verordnung: "Verordnung",
  Termin: "Termin",
  Abrechnung: "Abrechnung",
  Krankmeldung: "Krankmeldung",
  Sonstiges: "Sonstiges",
};

const STATUS_FILTER_OPTIONS: { label: string; value: KnowledgeEntryStatus | "all" }[] = [
  { label: "Alle", value: "all" },
  { label: "Aktiv", value: "aktiv" },
  { label: "Deaktiviert", value: "deaktiviert" },
  { label: "Abgelaufen", value: "abgelaufen" },
];

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatDateShort(d: string) {
  return new Date(d).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
}

export function WissenDashboard() {
  const [openQuestions, setOpenQuestions] = React.useState<OpenQuestion[]>(MOCK_OPEN_QUESTIONS);
  const [entries, setEntries] = React.useState<KnowledgeEntry[]>(MOCK_KNOWLEDGE_ENTRIES);
  const [statusFilter, setStatusFilter] = React.useState<KnowledgeEntryStatus | "all">("all");
  const [showFilterDropdown, setShowFilterDropdown] = React.useState(false);
  const [answerDialogQuestion, setAnswerDialogQuestion] = React.useState<OpenQuestion | null>(null);
  const [editEntry, setEditEntry] = React.useState<KnowledgeEntry | null>(null);
  const [showCreateEntry, setShowCreateEntry] = React.useState(false);

  const filteredEntries = entries.filter(
    (e) => statusFilter === "all" || e.status === statusFilter
  );

  const addEntry = (partial: Partial<KnowledgeEntry>) => {
    const entry: KnowledgeEntry = {
      id: `ke${Date.now()}`,
      titel: partial.titel ?? "",
      kategorie: (partial.kategorie as KnowledgeCategory) ?? "Allgemein",
      gueltigBis: partial.gueltigBis ?? null,
      status: (partial.status as KnowledgeEntryStatus) ?? "aktiv",
      wissenseintrag: partial.wissenseintrag ?? "",
      quelle: partial.quelle,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    if (entry.gueltigBis && new Date(entry.gueltigBis) < new Date()) entry.status = "abgelaufen";
    setEntries((prev) => [entry, ...prev]);
  };

  const updateEntry = (id: string, updates: Partial<KnowledgeEntry>) =>
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, ...updates } : e)));

  return (
    <div className="mx-auto w-full max-w-[1184px] px-8 max-md:px-4 pb-8 pt-7 max-md:pt-5">
      <h1
        className="text-[24px] font-semibold tracking-[-0.01em] mb-5"
        style={{ color: "#0A0A0F" }}
      >
        Wissensdatenbank
      </h1>

      <div className="flex flex-col gap-4">
        {/* Offene Fragen */}
        <div
          className="border rounded-[10px] bg-white flex flex-col"
          style={{ borderColor: "#E5E7EB" }}
        >
          <div
            className="text-[11px] font-semibold uppercase tracking-[0.06em] px-5"
            style={{ padding: "12px 20px 8px", color: "#9CA3AF" }}
          >
            Offene Fragen
          </div>
          {openQuestions.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={HelpCircle}
                title="Keine offenen Fragen"
                description="Mira konnte alle Fragen beantworten."
              />
            </div>
          ) : (
            <>
              {/* Desktop header */}
              <div
                className="hidden lg:grid items-center text-[11px] font-semibold uppercase tracking-[0.06em] px-5"
                style={{
                  padding: "8px 20px 6px",
                  color: "#9CA3AF",
                  gridTemplateColumns: "1fr 130px 150px 80px 76px",
                  gap: "16px",
                }}
              >
                <div>FRAGE</div>
                <div>HÄUFIGKEIT</div>
                <div>ZULETZT GESTELLT</div>
                <div>STATUS</div>
                <div />
              </div>
              {/* Tablet header */}
              <div
                className="hidden md:grid lg:hidden items-center text-[11px] font-semibold uppercase tracking-[0.06em] px-5"
                style={{
                  padding: "8px 20px 6px",
                  color: "#9CA3AF",
                  gridTemplateColumns: "1fr 60px 76px",
                  gap: "16px",
                }}
              >
                <div>FRAGE</div>
                <div>HÄUFIGKEIT</div>
                <div />
              </div>
              {openQuestions.map((q) => (
                <React.Fragment key={q.id}>
                  {/* Desktop row */}
                  <div
                    className="hidden lg:grid items-center h-[60px] cursor-pointer hover:bg-[#F9FAFB] transition-colors px-5 focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,0.12)]"
                    style={{
                      borderTop: "1px solid #F3F4F6",
                      gridTemplateColumns: "1fr 130px 150px 80px 76px",
                      gap: "16px",
                    }}
                    onClick={() => setAnswerDialogQuestion(q)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        setAnswerDialogQuestion(q);
                        e.preventDefault();
                      }
                    }}
                    // biome-ignore lint/a11y/useSemanticElements: interactive row with role=button for grid layout
                    role="button"
                    tabIndex={0}
                    aria-label={`Frage: ${q.frage}, ${q.haeufigkeit}x gestellt, zuletzt ${q.zuletztGestellt}`}
                  >
                    <p className="text-[14px] font-semibold truncate" style={{ color: "#0A0A0F" }}>
                      {q.frage}
                    </p>
                    <span className="text-[13px]" style={{ color: "#374151" }}>
                      {q.haeufigkeit}x gestellt
                    </span>
                    <span className="text-[13px]" style={{ color: "#374151" }}>
                      {formatDateShort(q.zuletztGestellt)}
                    </span>
                    <WissenStatusPill status={q.status} />
                    <div className="flex items-center justify-center">
                      <button
                        type="button"
                        className="flex items-center justify-center rounded-[6px] hover:bg-[#F3F4F6] focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,0.12)]"
                        style={{ width: "44px", height: "44px" }}
                        aria-label="Frage beantworten"
                      >
                        <ChevronRight
                          className="w-4 h-4"
                          style={{ color: "#9CA3AF" }}
                          strokeWidth={1.5}
                        />
                      </button>
                    </div>
                  </div>
                  {/* Tablet row */}
                  <div
                    className="hidden md:grid lg:hidden items-center h-[60px] cursor-pointer hover:bg-[#F9FAFB] transition-colors px-5 focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,0.12)]"
                    style={{
                      borderTop: "1px solid #F3F4F6",
                      gridTemplateColumns: "1fr 60px 76px",
                      gap: "16px",
                    }}
                    onClick={() => setAnswerDialogQuestion(q)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        setAnswerDialogQuestion(q);
                        e.preventDefault();
                      }
                    }}
                    // biome-ignore lint/a11y/useSemanticElements: interactive row with role=button for grid layout
                    role="button"
                    tabIndex={0}
                    aria-label={`Frage: ${q.frage}, ${q.haeufigkeit}x gestellt`}
                  >
                    <p className="text-[14px] font-semibold truncate" style={{ color: "#0A0A0F" }}>
                      {q.frage}
                    </p>
                    <span className="text-[13px]" style={{ color: "#374151" }}>
                      {q.haeufigkeit}x
                    </span>
                    <div className="flex items-center justify-center">
                      <button
                        type="button"
                        className="flex items-center justify-center rounded-[6px] hover:bg-[#F3F4F6] focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,0.12)]"
                        style={{ width: "44px", height: "44px" }}
                        aria-label="Frage beantworten"
                      >
                        <ChevronRight
                          className="w-4 h-4"
                          style={{ color: "#9CA3AF" }}
                          strokeWidth={1.5}
                        />
                      </button>
                    </div>
                  </div>
                  {/* Mobile card */}
                  <div
                    className="md:hidden flex flex-col gap-2 px-4 py-3 cursor-pointer hover:bg-[#F9FAFB] transition-colors focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,0.12)]"
                    style={{ borderTop: "1px solid #F3F4F6" }}
                    onClick={() => setAnswerDialogQuestion(q)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        setAnswerDialogQuestion(q);
                        e.preventDefault();
                      }
                    }}
                    // biome-ignore lint/a11y/useSemanticElements: interactive card with role=button for mobile layout
                    role="button"
                    tabIndex={0}
                    aria-label={`Frage: ${q.frage}, ${q.haeufigkeit}x gestellt, zuletzt ${q.zuletztGestellt}`}
                  >
                    <p className="text-[15px] font-semibold" style={{ color: "#0A0A0F" }}>
                      {q.frage}
                    </p>
                    <p className="text-[13px]" style={{ color: "#6B7280" }}>
                      {q.haeufigkeit}x · {formatDate(q.zuletztGestellt)}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <button
                        type="button"
                        className="h-[36px] px-[12px] rounded-[6px] text-[13px] font-semibold"
                        style={{ background: "#0A0A0F", color: "#FFFFFF" }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setAnswerDialogQuestion(q);
                        }}
                      >
                        Beantworten
                      </button>
                      <button
                        type="button"
                        className="h-[36px] px-[12px] rounded-[6px] text-[13px] font-medium border"
                        style={{ borderColor: "#D1D5DB", color: "#374151" }}
                      >
                        Archivieren
                      </button>
                    </div>
                  </div>
                </React.Fragment>
              ))}
            </>
          )}
        </div>

        {/* Wissenseinträge */}
        <div
          className="border rounded-[10px] bg-white flex flex-col"
          style={{ borderColor: "#E5E7EB" }}
        >
          <div
            className="flex items-center justify-between max-md:flex-wrap max-md:gap-2"
            style={{ padding: "16px 20px", borderBottom: "1px solid #F3F4F6" }}
          >
            <h3
              className="text-[16px] font-semibold whitespace-nowrap"
              style={{ color: "#0A0A0F" }}
            >
              Wissenseinträge
            </h3>
            <div className="flex items-center gap-3 max-md:flex-wrap">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowFilterDropdown(!showFilterDropdown)}
                  className="inline-flex items-center gap-1.5 h-[36px] px-[10px] rounded-[6px] text-[13px] font-medium border bg-white hover:bg-[#F9FAFB]"
                  style={{ borderColor: "#D1D5DB", color: "#374151" }}
                >
                  {STATUS_FILTER_OPTIONS.find((o) => o.value === statusFilter)?.label}
                  <ChevronDown className="w-3 h-3" style={{ color: "#6B7280" }} strokeWidth={1.5} />
                </button>
                {showFilterDropdown && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setShowFilterDropdown(false)}
                      role="presentation"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          setShowFilterDropdown(false);
                        }
                      }}
                    />
                    <div
                      className="absolute right-0 z-20 mt-1 border rounded-[8px] bg-white shadow-menu overflow-hidden"
                      style={{ minWidth: "140px", borderColor: "#E5E7EB" }}
                    >
                      {STATUS_FILTER_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setStatusFilter(opt.value);
                            setShowFilterDropdown(false);
                          }}
                          className="w-full text-left h-[32px] px-[10px] text-[13px] font-medium hover:bg-[#F5F7FA]"
                          style={{ color: statusFilter === opt.value ? "#0A0A0F" : "#374151" }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowCreateEntry(true)}
                className="inline-flex items-center gap-1.5 h-[36px] px-[12px] rounded-[6px] text-[13px] font-semibold"
                style={{ background: "#0A0A0F", color: "#FFFFFF" }}
              >
                <Plus className="w-[14px] h-[14px]" strokeWidth={1.5} />+ Eintrag
              </button>
            </div>
          </div>
          {filteredEntries.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Book}
                title="Keine Wissenseinträge"
                description={
                  statusFilter === "all"
                    ? "Lege den ersten Wissenseintrag an."
                    : "Keine Einträge mit diesem Status."
                }
                action={
                  statusFilter === "all"
                    ? { label: "+ Eintrag anlegen", onClick: () => setShowCreateEntry(true) }
                    : undefined
                }
              />
            </div>
          ) : (
            <>
              {/* Desktop header */}
              <div
                className="hidden lg:grid items-center text-[11px] font-semibold uppercase tracking-[0.06em] px-5"
                style={{
                  padding: "8px 20px 6px",
                  color: "#9CA3AF",
                  gridTemplateColumns: "1.3fr 130px 120px 200px 80px 36px",
                  gap: "16px",
                }}
              >
                <div>TITEL</div>
                <div>KATEGORIE</div>
                <div>GÜLTIG BIS</div>
                <div>STATUS</div>
                <div />
                <div />
              </div>
              {/* Tablet header */}
              <div
                className="hidden md:grid lg:hidden items-center text-[11px] font-semibold uppercase tracking-[0.06em] px-5"
                style={{
                  padding: "8px 20px 6px",
                  color: "#9CA3AF",
                  gridTemplateColumns: "1.4fr 120px 170px 70px 36px",
                  gap: "16px",
                }}
              >
                <div>TITEL</div>
                <div>KATEGORIE</div>
                <div>GÜLTIG BIS</div>
                <div>STATUS</div>
                <div />
              </div>
              {filteredEntries.map((entry) => (
                <React.Fragment key={entry.id}>
                  {/* Desktop row */}
                  <div
                    className="hidden lg:grid items-center h-[60px] px-5"
                    style={{
                      borderTop: "1px solid #F3F4F6",
                      gridTemplateColumns: "1.3fr 130px 120px 200px 80px 36px",
                      gap: "16px",
                    }}
                  >
                    <p className="text-[14px] font-semibold truncate" style={{ color: "#0A0A0F" }}>
                      {entry.titel}
                    </p>
                    <span className="text-[13px]" style={{ color: "#374151" }}>
                      {CATEGORY_LABELS[entry.kategorie]}
                    </span>
                    <span className="text-[13px] tabular-nums" style={{ color: "#6B7280" }}>
                      {entry.gueltigBis ? formatDate(entry.gueltigBis) : "—"}
                    </span>
                    <WissenStatusPill status={entry.status} />
                    <div />
                    <div className="flex items-center justify-center">
                      <ContextMenu
                        items={[
                          ...(entry.status === "aktiv" || entry.status === "abgelaufen"
                            ? [
                                {
                                  id: "edit",
                                  label: "Bearbeiten",
                                  icon: <Pencil className="w-5 h-5" strokeWidth={2} />,
                                  onClick: () => setEditEntry(entry),
                                },
                              ]
                            : [
                                {
                                  id: "reactivate",
                                  label: "Wieder aktivieren",
                                  icon: <RotateCcw className="w-5 h-5" strokeWidth={2} />,
                                  onClick: () => updateEntry(entry.id, { status: "aktiv" }),
                                },
                              ]),
                          ...(entry.status === "aktiv"
                            ? [
                                {
                                  id: "deactivate",
                                  label: "Deaktivieren",
                                  icon: <XCircle className="w-5 h-5" strokeWidth={2} />,
                                  onClick: () => updateEntry(entry.id, { status: "deaktiviert" }),
                                },
                              ]
                            : []),
                        ]}
                      />
                    </div>
                  </div>
                  {/* Tablet row */}
                  <div
                    className="hidden md:grid lg:hidden items-center h-[60px] px-5"
                    style={{
                      borderTop: "1px solid #F3F4F6",
                      gridTemplateColumns: "1.4fr 120px 170px 70px 36px",
                      gap: "16px",
                    }}
                  >
                    <p className="text-[14px] font-semibold truncate" style={{ color: "#0A0A0F" }}>
                      {entry.titel}
                    </p>
                    <span className="text-[13px]" style={{ color: "#374151" }}>
                      {CATEGORY_LABELS[entry.kategorie]}
                    </span>
                    <span className="text-[13px] tabular-nums" style={{ color: "#6B7280" }}>
                      {entry.gueltigBis ? formatDate(entry.gueltigBis) : "—"}
                    </span>
                    <WissenStatusPill status={entry.status} />
                    <div className="flex items-center justify-center">
                      <ContextMenu
                        items={[
                          ...(entry.status === "aktiv" || entry.status === "abgelaufen"
                            ? [
                                {
                                  id: "edit",
                                  label: "Bearbeiten",
                                  icon: <Pencil className="w-5 h-5" strokeWidth={2} />,
                                  onClick: () => setEditEntry(entry),
                                },
                              ]
                            : [
                                {
                                  id: "reactivate",
                                  label: "Wieder aktivieren",
                                  icon: <RotateCcw className="w-5 h-5" strokeWidth={2} />,
                                  onClick: () => updateEntry(entry.id, { status: "aktiv" }),
                                },
                              ]),
                          ...(entry.status === "aktiv"
                            ? [
                                {
                                  id: "deactivate",
                                  label: "Deaktivieren",
                                  icon: <XCircle className="w-5 h-5" strokeWidth={2} />,
                                  onClick: () => updateEntry(entry.id, { status: "deaktiviert" }),
                                },
                              ]
                            : []),
                        ]}
                      />
                    </div>
                  </div>
                  {/* Mobile row */}
                  <div
                    className="md:hidden flex items-center px-4 py-3"
                    style={{ borderTop: "1px solid #F3F4F6" }}
                  >
                    <div className="flex-1 min-w-0">
                      <p
                        className="text-[15px] font-semibold truncate"
                        style={{ color: "#0A0A0F" }}
                      >
                        {entry.titel}
                      </p>
                      <p className="text-[13px] truncate mt-0.5" style={{ color: "#9CA3AF" }}>
                        {CATEGORY_LABELS[entry.kategorie]}
                        {entry.gueltigBis ? ` · Gültig bis ${formatDate(entry.gueltigBis)}` : ""}
                        {entry.status === "aktiv"
                          ? ` · ${entry.id === "ke1" ? "42× genutzt" : "18× genutzt"}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex-none ml-2">
                      <ContextMenu
                        items={[
                          ...(entry.status === "aktiv" || entry.status === "abgelaufen"
                            ? [
                                {
                                  id: "edit",
                                  label: "Bearbeiten",
                                  icon: <Pencil className="w-5 h-5" strokeWidth={2} />,
                                  onClick: () => setEditEntry(entry),
                                },
                              ]
                            : [
                                {
                                  id: "reactivate",
                                  label: "Wieder aktivieren",
                                  icon: <RotateCcw className="w-5 h-5" strokeWidth={2} />,
                                  onClick: () => updateEntry(entry.id, { status: "aktiv" }),
                                },
                              ]),
                          ...(entry.status === "aktiv"
                            ? [
                                {
                                  id: "deactivate",
                                  label: "Deaktivieren",
                                  icon: <XCircle className="w-5 h-5" strokeWidth={2} />,
                                  onClick: () => updateEntry(entry.id, { status: "deaktiviert" }),
                                },
                              ]
                            : []),
                        ]}
                      />
                    </div>
                  </div>
                </React.Fragment>
              ))}
            </>
          )}
        </div>
      </div>

      {answerDialogQuestion && (
        <AnswerQuestionDialog
          question={answerDialogQuestion}
          onClose={() => setAnswerDialogQuestion(null)}
          onSaved={(entry) => {
            addEntry(entry);
            setAnswerDialogQuestion(null);
            setOpenQuestions((prev) =>
              prev.map((q) =>
                q.id === answerDialogQuestion.id ? { ...q, status: "beantwortet" as const } : q
              )
            );
          }}
        />
      )}

      {(editEntry || showCreateEntry) && (
        <EditEntryDialog
          entry={editEntry}
          onClose={() => {
            setEditEntry(null);
            setShowCreateEntry(false);
          }}
          onSaved={(entry) => {
            if (editEntry) {
              updateEntry(editEntry.id, entry);
            } else {
              addEntry(entry);
            }
            setEditEntry(null);
            setShowCreateEntry(false);
          }}
        />
      )}
    </div>
  );
}
