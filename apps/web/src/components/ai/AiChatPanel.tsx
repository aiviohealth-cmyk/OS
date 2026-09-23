"use client";

import { useState, useCallback } from "react";
import { useAiChat } from "./AiChatContext";
import { X, Sparkles, ChevronLeft, Waves, History, Check, Edit, RotateCcw } from "lucide-react";
import { AiStrip } from "@/components/telefonassistenz/AiStrip";

type Turn = { id: string; role: "user" | "assistant"; text: string; timestamp: Date };
type TaskCard = {
  id: string;
  title: string;
  description: string;
  state: "pending" | "confirmed" | "customized" | "dismissed";
};

const SUGGESTED_TASKS: TaskCard[] = [
  {
    id: "t1",
    title: "Dokumentation prüfen",
    description: "3 offene Leistungsnachweise für heute",
    state: "pending",
  },
  {
    id: "t2",
    title: "Touren optimieren",
    description: "2 Überschneidungen in der Nachmittagstour",
    state: "pending",
  },
  {
    id: "t3",
    title: "Qualifikationen aktualisieren",
    description: "2 Mitarbeiter mit bald ablaufenden Zertifikaten",
    state: "pending",
  },
];

export function AiChatPanel() {
  const { isOpen, closeChat } = useAiChat();
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<Turn[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Hallo! Ich bin Orai, dein KI-Assistent. Ich kann dir bei Touren, Dokumentation und Fragen helfen. Was möchtest du tun?",
      timestamp: new Date(),
    },
  ]);
  const [tasks, setTasks] = useState<TaskCard[]>(SUGGESTED_TASKS);
  const [showHistory, setShowHistory] = useState(false);
  const [activeTab, setActiveTab] = useState<"assistant" | "support">("assistant");

  const handleSend = useCallback(() => {
    if (!input.trim()) return;
    setTurns((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: input.trim(), timestamp: new Date() },
    ]);
    setInput("");
    setTimeout(
      () =>
        setTurns((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            text: "Ich habe deine Anfrage erhalten. Ich analysiere die Daten und melde mich gleich mit einem Vorschlag.",
            timestamp: new Date(),
          },
        ]),
      600
    );
  }, [input]);

  const handleTaskAction = useCallback(
    (taskId: string, action: "confirmed" | "customized" | "dismissed") => {
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, state: action } : t)));
    },
    []
  );

  if (!isOpen) return null;

  const pendingTasks = tasks.filter((t) => t.state === "pending");

  return (
    <>
      {/* Mobile: Fullscreen Sheet */}
      <div className="md:hidden fixed inset-0 z-50 flex flex-col bg-white">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHistory(!showHistory)}
              aria-label="Verlauf"
              className="w-9 h-9 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors text-gray-700"
            >
              <History className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-0 bg-gray-100 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setActiveTab("assistant")}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  activeTab === "assistant"
                    ? "bg-white text-[#0A0A0F] shadow-sm"
                    : "text-[#6B7280] hover:text-[#0A0A0F]"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-4 rounded-full bg-gradient-to-br from-[#ff006e] via-[#ff9900] via-[#00dd44] via-[#00bbff] to-[#7b2fff] flex items-center justify-center">
                    <Sparkles className="w-2.5 h-2.5 text-white" />
                  </div>
                  Assistent
                </div>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("support")}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  activeTab === "support"
                    ? "bg-white text-[#0A0A0F] shadow-sm"
                    : "text-[#6B7280] hover:text-[#0A0A0F]"
                }`}
              >
                Support
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Wellenform anzeigen"
              className="w-9 h-9 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors text-gray-700"
            >
              <Waves className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={closeChat}
              aria-label="Schließen"
              className="w-9 h-9 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors text-gray-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          {turns.map((turn) => (
            <div
              key={turn.id}
              className="grid"
              style={{ gridTemplateColumns: "48px minmax(0,1fr)", gap: "12px" }}
            >
              {turn.role === "assistant" ? (
                <div className="flex items-start pt-1">
                  <AiStrip className="mt-1" />
                </div>
              ) : (
                <div />
              )}
              <div>
                <div className="flex items-center gap-1.5 mb-1">
                  <span
                    className="text-[11px] font-bold uppercase"
                    style={{ letterSpacing: "0.12em" }}
                  >
                    {turn.role === "assistant" ? (
                      <span className="text-[#6B7280] flex items-center gap-1.5">
                        <AiStrip />
                        Orai
                      </span>
                    ) : (
                      <span className="text-[#0A0A0F]">Du</span>
                    )}
                  </span>
                </div>
                <div
                  className={`rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    turn.role === "user"
                      ? "bg-[#0A0A0F] text-white rounded-br-sm"
                      : "bg-[#F3F4F6] text-[#0A0A0F] rounded-bl-sm"
                  }`}
                  style={{ fontSize: "15px", lineHeight: "1.45" }}
                >
                  <p>{turn.text}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {pendingTasks.length > 0 && (
          <div className="px-4 pb-2 space-y-2">
            {pendingTasks.map((task) => (
              <div
                key={task.id}
                className="border border-[#E5E7EB] bg-white shadow-sm"
                style={{ padding: "12px 14px", borderRadius: "10px" }}
              >
                <div className="flex items-start gap-3">
                  <div
                    className="flex items-center justify-center shrink-0 bg-[#F3F4F6]"
                    style={{ width: "36px", height: "36px", borderRadius: "8px" }}
                  >
                    <Sparkles className="w-4 h-4 text-[#6B7280]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">
                      Vorgeschlagene Aktion
                    </span>
                    <p className="text-sm font-semibold text-[#0A0A0F] mt-0.5">{task.title}</p>
                    <p className="text-xs text-[#6B7280] mt-0.5">{task.description}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        type="button"
                        onClick={() => handleTaskAction(task.id, "confirmed")}
                        className="inline-flex items-center gap-1 h-7 min-h-[44px] px-3 rounded-md bg-[#0A0A0F] text-white text-xs font-medium hover:bg-[#1A1A2E] transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" /> Bestätigen
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTaskAction(task.id, "customized")}
                        className="inline-flex items-center gap-1 h-7 min-h-[44px] px-3 rounded-md border border-gray-300 bg-white text-[#0A0A0F] text-xs font-medium hover:bg-gray-50 transition-colors"
                      >
                        <Edit className="w-3.5 h-3.5" /> Anpassen
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTaskAction(task.id, "dismissed")}
                        className="inline-flex items-center gap-1 h-7 min-h-[44px] px-3 rounded-md text-xs text-[#6B7280] hover:text-[#0A0A0F] transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Verwerfen
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="px-4 py-3 border-t border-gray-200 shrink-0 bg-white">
          <div className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Nachricht eingeben..."
              rows={1}
              className="flex-1 resize-none outline-none text-sm text-[#0A0A0F] placeholder-[#9CA3AF] leading-5"
              style={{
                padding: "6px 0",
                borderRadius: "10px",
                minHeight: "32px",
                maxHeight: "160px",
              }}
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={!input.trim()}
              className="h-10 min-h-[44px] px-4 rounded-lg bg-[#0A0A0F] text-white text-sm font-medium hover:bg-[#1A1A2E] transition-colors disabled:opacity-50 shrink-0"
            >
              Senden
            </button>
          </div>
        </div>
      </div>

      {/* Desktop: 760px docked panel */}
      <div className="hidden md:block">
        <div
          className="fixed top-14 right-0 bottom-0 z-40 bg-white border-l border-gray-200 shadow-2xl flex flex-col"
          style={{ width: "760px" }}
        >
          <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#ff006e] via-[#ff9900] via-[#00dd44] via-[#00bbff] to-[#7b2fff] opacity-80" />

          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowHistory(!showHistory)}
                aria-label="Verlauf"
                className="w-8 h-8 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors text-gray-500"
              >
                <History className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-0 bg-gray-100 rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => setActiveTab("assistant")}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    activeTab === "assistant"
                      ? "bg-white text-[#0A0A0F] shadow-sm"
                      : "text-[#6B7280] hover:text-[#0A0A0F]"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <div className="w-4 h-4 rounded-full bg-gradient-to-br from-[#ff006e] via-[#ff9900] via-[#00dd44] via-[#00bbff] to-[#7b2fff] flex items-center justify-center">
                      <Sparkles className="w-2.5 h-2.5 text-white" />
                    </div>
                    Assistent
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("support")}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    activeTab === "support"
                      ? "bg-white text-[#0A0A0F] shadow-sm"
                      : "text-[#6B7280] hover:text-[#0A0A0F]"
                  }`}
                >
                  Support
                </button>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Wellenform anzeigen"
                className="w-8 h-8 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors text-gray-500"
              >
                <Waves className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={closeChat}
                aria-label="Schließen"
                className="w-8 h-8 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors text-gray-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
            {turns.map((turn) => (
              <div
                key={turn.id}
                className="grid"
                style={{ gridTemplateColumns: "48px minmax(0,1fr)", gap: "12px" }}
              >
                {turn.role === "assistant" ? (
                  <div className="flex items-start pt-1">
                    <AiStrip />
                  </div>
                ) : (
                  <div />
                )}
                <div>
                  <div className="flex items-center gap-1.5 mb-1">
                    <span
                      className="text-[11px] font-bold uppercase"
                      style={{ letterSpacing: "0.12em" }}
                    >
                      {turn.role === "assistant" ? (
                        <span className="text-[#6B7280] flex items-center gap-1.5">
                          <AiStrip />
                          Orai
                        </span>
                      ) : (
                        <span className="text-[#0A0A0F]">Du</span>
                      )}
                    </span>
                  </div>
                  <div
                    className={`rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      turn.role === "user"
                        ? "bg-[#0A0A0F] text-white rounded-br-sm"
                        : "bg-[#F3F4F6] text-[#0A0A0F] rounded-bl-sm"
                    }`}
                    style={{ fontSize: "15px", lineHeight: "1.45" }}
                  >
                    <p>{turn.text}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {pendingTasks.length > 0 && (
            <div className="px-5 pb-2 space-y-2">
              {pendingTasks.map((task) => (
                <div
                  key={task.id}
                  className="border border-[#E5E7EB] bg-white shadow-sm"
                  style={{ padding: "12px 14px", borderRadius: "10px" }}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="flex items-center justify-center shrink-0 bg-[#F3F4F6]"
                      style={{ width: "36px", height: "36px", borderRadius: "8px" }}
                    >
                      <Sparkles className="w-4 h-4 text-[#6B7280]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">
                        Vorgeschlagene Aktion
                      </span>
                      <p className="text-sm font-semibold text-[#0A0A0F] mt-0.5">{task.title}</p>
                      <p className="text-xs text-[#6B7280] mt-0.5">{task.description}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          type="button"
                          onClick={() => handleTaskAction(task.id, "confirmed")}
                          className="inline-flex items-center gap-1 h-7 min-h-[44px] px-3 rounded-md bg-[#0A0A0F] text-white text-xs font-medium hover:bg-[#1A1A2E] transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" /> Bestätigen
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTaskAction(task.id, "customized")}
                          className="inline-flex items-center gap-1 h-7 min-h-[44px] px-3 rounded-md border border-gray-300 bg-white text-[#0A0A0F] text-xs font-medium hover:bg-gray-50 transition-colors"
                        >
                          <Edit className="w-3.5 h-3.5" /> Anpassen
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTaskAction(task.id, "dismissed")}
                          className="inline-flex items-center gap-1 h-7 min-h-[44px] px-3 rounded-md text-xs text-[#6B7280] hover:text-[#0A0A0F] transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Verwerfen
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="px-5 pb-2">
            <div className="flex flex-wrap gap-2">
              {["Meine nächste Tour", "Offene Aufgaben", "Dienstplan heute"].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setInput(chip)}
                  className="h-7 min-h-[44px] px-3 rounded-full border border-gray-200 bg-white text-xs text-[#6B7280] hover:border-gray-400 hover:text-[#0A0A0F] transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          <div className="px-5 py-3 border-t border-gray-200 shrink-0 bg-white">
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Nachricht eingeben..."
                rows={1}
                className="flex-1 resize-none outline-none text-sm text-[#0A0A0F] placeholder-[#9CA3AF] leading-5"
                style={{
                  padding: "6px 0",
                  borderRadius: "10px",
                  minHeight: "32px",
                  maxHeight: "160px",
                }}
              />
              <button
                type="button"
                onClick={handleSend}
                disabled={!input.trim()}
                className="h-10 min-h-[44px] px-4 rounded-lg bg-[#0A0A0F] text-white text-sm font-medium hover:bg-[#1A1A2E] transition-colors disabled:opacity-50 shrink-0"
              >
                Senden
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
