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
  Search,
  Archive,
} from "lucide-react";
import { StatusToggle } from "./StatusToggle";
import { SubNav, type SubNavSegment } from "./SubNav";
import { AiHintCard } from "./AiHintCard";
import { AiStrip } from "./AiStrip";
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

const CATEGORY_OPTIONS: KnowledgeCategory[] = [
  "Allgemein",
  "Verordnung",
  "Termin",
  "Abrechnung",
  "Krankmeldung",
  "Sonstiges",
];

const STATUS_FILTER_OPTIONS: { label: string; value: KnowledgeEntryStatus | "all" }[] = [
  { label: "Alle", value: "all" },
  { label: "Aktiv", value: "aktiv" },
  { label: "Deaktiviert", value: "deaktiviert" },
  { label: "Abgelaufen", value: "abgelaufen" },
];

const SEGMENTS: SubNavSegment[] = [
  { id: "overview", label: "\u00dcbersicht" },
  { id: "tickets", label: "Tickets", count: 12 },
  { id: "contacts", label: "Kontakte" },
  { id: "knowledge", label: "Wissensdatenbank" },
  { id: "settings", label: "Einstellungen" },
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
  const [categoryFilter, setCategoryFilter] = React.useState<KnowledgeCategory | "all">("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [showFilterDropdown, setShowFilterDropdown] = React.useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = React.useState(false);
  const [answerDialogQuestion, setAnswerDialogQuestion] = React.useState<OpenQuestion | null>(null);
  const [editEntry, setEditEntry] = React.useState<KnowledgeEntry | null>(null);
  const [showCreateEntry, setShowCreateEntry] = React.useState(false);
  const [telephoneActive, setTelephoneActive] = React.useState(true);
  const [activeTab, setActiveTab] = React.useState("knowledge");

  const filteredEntries = entries.filter((e) => {
    if (statusFilter !== "all" && e.status !== statusFilter) return false;
    if (categoryFilter !== "all" && e.kategorie !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (!e.titel.toLowerCase().includes(q) && !e.wissenseintrag.toLowerCase().includes(q))
        return false;
    }
    return true;
  });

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

  const archiveQuestion = (id: string) => {
    setOpenQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  return (
    <>
      <style>{`
        @media (min-width: 768px) and (max-width: 1024px) {
          .tablet-grid-open-questions {
            grid-template-columns: 1fr 60px 76px !important;
          }
          .tablet-grid-entries {
            grid-template-columns: 1.4fr 120px 170px 70px 36px !important;
          }
        }
      `}</style>
      <div className="mx-auto w-full max-w-[1184px] px-8 max-md:px-4 pb-8 pt-7 max-md:pt-5">
        <div className="flex items-center gap-[14px] mb-4">
          <h1 className="text-[24px] font-semibold tracking-[-.01em] text-[#0A0A0F] m-0">
            Telefonassistenz
          </h1>
          <StatusToggle checked={telephoneActive} onCheckedChange={setTelephoneActive} />
        </div>

        <SubNav segments={SEGMENTS} active={activeTab} onSelect={setActiveTab} />

        <div className="mt-5 flex flex-col gap-4">
          <AiHintCard
            variant="questions"
            title={`${openQuestions.length} Frage${openQuestions.length !== 1 ? "n" : ""} konnte Mira diese Woche nicht beantworten`}
            ctaLabel="Jetzt beantworten"
            onCta={() => {
              if (openQuestions.length > 0) setAnswerDialogQuestion(openQuestions[0] ?? null);
            }}
            onDismiss={() => {}}
          />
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
                  className="hidden md:grid items-center text-[11px] font-semibold uppercase tracking-[0.06em] px-5 tablet-grid-open-questions"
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
                {openQuestions.map((q) => (
                  <React.Fragment key={q.id}>
                    {/* Desktop/Tablet row */}
                    <div
                      className="hidden max-md:hidden md:grid items-center h-[60px] cursor-pointer hover:bg-[#F9FAFB] transition-colors px-5 tablet-grid-open-questions"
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
                      // biome-ignore lint/a11y/useSemanticElements: WCAG 2.2 AA requires role="button" for keyboard-navigable div; onClick is present
                      role="button"
                      tabIndex={0}
                      aria-label={`Frage "${q.frage}" beantworten`}
                    >
                      <p
                        className="text-[14px] font-semibold truncate"
                        style={{ color: "#0A0A0F" }}
                      >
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
                          className="flex items-center justify-center rounded-[6px] hover:bg-[#F3F4F6]"
                          style={{ width: "36px", height: "36px" }}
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
                      className="md:hidden flex flex-col border-b"
                      style={{ borderColor: "#F3F4F6", padding: "12px 16px" }}
                    >
                      <div className="flex items-start gap-2">
                        <AiStrip className="mt-1" />
                        <div className="flex-1 min-w-0">
                          <p
                            className="text-[15px] font-semibold truncate"
                            style={{ color: "#0A0A0F", fontWeight: 600 }}
                          >
                            {q.frage}
                          </p>
                          <p className="text-[13px] mt-0.5" style={{ color: "#6B7280" }}>
                            {q.haeufigkeit}x · {formatDateShort(q.zuletztGestellt)}
                            {q.vonTicket ? ` · ${q.vonTicket}` : ""}
                          </p>
                        </div>
                        <WissenStatusPill status={q.status} />
                      </div>
                      <div className="flex items-center gap-2 mt-3">
                        <button
                          type="button"
                          onClick={() => setAnswerDialogQuestion(q)}
                          className="h-[28px] px-[10px] rounded-[6px] text-[12px] font-semibold"
                          style={{ background: "#0A0A0F", color: "#FFFFFF" }}
                        >
                          Beantworten
                        </button>
                        <button
                          type="button"
                          onClick={() => archiveQuestion(q.id)}
                          className="inline-flex items-center gap-1 h-[28px] px-[10px] rounded-[6px] text-[12px] font-medium border bg-white"
                          style={{ borderColor: "#D1D5DB", color: "#374151" }}
                        >
                          <Archive className="w-3 h-3" strokeWidth={1.5} />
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
              className="flex items-center justify-between"
              style={{ padding: "16px 20px", borderBottom: "1px solid #F3F4F6" }}
            >
              <h3 className="text-[16px] font-semibold" style={{ color: "#0A0A0F" }}>
                Wissenseinträge
              </h3>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateEntry(true)}
                  className="inline-flex items-center gap-1.5 h-[36px] max-md:h-[44px] px-[12px] rounded-[6px] text-[13px] font-semibold"
                  style={{ background: "#0A0A0F", color: "#FFFFFF" }}
                >
                  <Plus className="w-[14px] h-[14px]" strokeWidth={1.5} />+ Eintrag
                </button>
              </div>
            </div>
            {/* Toolbar: Search + Category/Status filter */}
            <div
              className="flex items-center gap-3 px-5 py-3 max-md:flex-col max-md:items-stretch"
              style={{ borderBottom: "1px solid #F3F4F6" }}
            >
              <div className="relative flex-1 max-w-[280px] max-md:max-w-full">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
                  style={{ color: "#9CA3AF" }}
                  strokeWidth={1.5}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Suchen..."
                  className="w-full h-[36px] max-md:h-[44px] rounded-[6px] border pl-9 pr-3 text-[13px] outline-none"
                  style={{ borderColor: "#D1D5DB", color: "#0A0A0F" }}
                />
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                    className="inline-flex items-center gap-1.5 h-[36px] max-md:h-[44px] px-[10px] rounded-[6px] text-[13px] font-medium border bg-white hover:bg-[#F9FAFB]"
                    style={{ borderColor: "#D1D5DB", color: "#374151" }}
                  >
                    {categoryFilter === "all" ? "Kategorie" : CATEGORY_LABELS[categoryFilter]}
                    <ChevronDown
                      className="w-3 h-3"
                      style={{ color: "#6B7280" }}
                      strokeWidth={1.5}
                    />
                  </button>
                  {showCategoryDropdown && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setShowCategoryDropdown(false)}
                        role="presentation"
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") setShowCategoryDropdown(false);
                        }}
                      />
                      <div
                        className="absolute left-0 z-20 mt-1 border rounded-[8px] bg-white shadow-menu overflow-hidden"
                        style={{ minWidth: "140px", borderColor: "#E5E7EB" }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setCategoryFilter("all");
                            setShowCategoryDropdown(false);
                          }}
                          className="w-full text-left h-[32px] px-[10px] text-[13px] font-medium hover:bg-[#F5F7FA]"
                          style={{ color: categoryFilter === "all" ? "#0A0A0F" : "#374151" }}
                        >
                          Alle
                        </button>
                        {CATEGORY_OPTIONS.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setCategoryFilter(cat);
                              setShowCategoryDropdown(false);
                            }}
                            className="w-full text-left h-[32px] px-[10px] text-[13px] font-medium hover:bg-[#F5F7FA]"
                            style={{ color: categoryFilter === cat ? "#0A0A0F" : "#374151" }}
                          >
                            {CATEGORY_LABELS[cat]}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowFilterDropdown(!showFilterDropdown)}
                    className="inline-flex items-center gap-1.5 h-[36px] max-md:h-[44px] px-[10px] rounded-[6px] text-[13px] font-medium border bg-white hover:bg-[#F9FAFB]"
                    style={{ borderColor: "#D1D5DB", color: "#374151" }}
                  >
                    {STATUS_FILTER_OPTIONS.find((o) => o.value === statusFilter)?.label}
                    <ChevronDown
                      className="w-3 h-3"
                      style={{ color: "#6B7280" }}
                      strokeWidth={1.5}
                    />
                  </button>
                  {showFilterDropdown && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setShowFilterDropdown(false)}
                        role="presentation"
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") setShowFilterDropdown(false);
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
                <div
                  className="hidden md:grid items-center text-[11px] font-semibold uppercase tracking-[0.06em] px-5 tablet-grid-entries"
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
                {filteredEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className="md:grid items-center md:h-[60px] max-md:flex max-md:flex-col max-md:min-h-[64px] max-md:gap-1 max-md:p-4 md:px-5 tablet-grid-entries"
                    style={{
                      borderTop: "1px solid #F3F4F6",
                      gridTemplateColumns: "1.3fr 130px 120px 200px 80px 36px",
                      gap: "16px",
                    }}
                    // biome-ignore lint/a11y/useSemanticElements: WCAG 2.2 AA requires role="button" for keyboard-navigable div; onClick is present
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") setEditEntry(entry);
                    }}
                    onClick={() => setEditEntry(entry)}
                    aria-label={`${entry.titel} bearbeiten`}
                  >
                    <p
                      className="text-[14px] font-semibold truncate max-md:mb-0"
                      style={{ color: "#0A0A0F" }}
                    >
                      {entry.titel}
                    </p>
                    <div className="max-md:flex max-md:items-center max-md:gap-2 max-md:flex-wrap md:contents">
                      <span className="text-[13px] max-md:text-[12px]" style={{ color: "#374151" }}>
                        {CATEGORY_LABELS[entry.kategorie]}
                      </span>
                      <span
                        className="text-[13px] max-md:text-[12px] tabular-nums"
                        style={{ color: "#6B7280" }}
                      >
                        {entry.gueltigBis ? formatDate(entry.gueltigBis) : "—"}
                      </span>
                      <WissenStatusPill status={entry.status} />
                      <div className="flex items-center max-md:ml-auto">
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
                  </div>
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
    </>
  );
}
