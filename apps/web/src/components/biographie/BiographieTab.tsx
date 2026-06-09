"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toaster";
import { BookOpen, Star, Heart, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { AngehoerigeEinladung } from "./AngehoerigeEinladung";
import { BiographieHero } from "./BiographieHero";
import { QuickAddWidget } from "./QuickAddWidget";

interface BiographyEntry {
  id: string;
  feld: "lebensgeschichte" | "vorlieben" | "ressourcen" | "kontakte";
  inhalt: string;
  autorTyp: "pflegekraft" | "angehoerige";
  timestamp: string;
}

interface Biography {
  klientId: string;
  lebensgeschichte: string;
  vorlieben: string[];
  ressourcen: string;
  kommunikation: string;
  sozialesNetz: string;
  entries?: BiographyEntry[];
}

interface BiographieTabProps {
  patientId: string;
  patientName?: {
    vorname: string;
    nachname: string;
    geburtsdatum?: string;
    pflegeGrad?: string;
  };
}

type TabType = "leben" | "vorlieben" | "ressourcen" | "kontakte";

const TABS: { id: TabType; label: string; icon: string }[] = [
  { id: "leben", label: "Leben", icon: "📖" },
  { id: "vorlieben", label: "Vorlieben", icon: "⭐" },
  { id: "ressourcen", label: "Ressourcen", icon: "💪" },
  { id: "kontakte", label: "Kontakte", icon: "👥" },
];

export function BiographieTab({ patientId, patientName }: BiographieTabProps) {
  const [activeTab, setActiveTab] = useState<TabType>("leben");
  const [biography, setBiography] = useState<Biography | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showAngehoerige, setShowAngehoerige] = useState(false);
  const toast = useToast();

  useEffect(() => {
    fetchBiography();
  }, []);

  const fetchBiography = async () => {
    try {
      const response = await fetch(`/api/v1/clients/${patientId}/biography`);
      if (response.ok) {
        const data = await response.json();
        setBiography(data);
      }
    } catch (error) {
      console.error("Failed to fetch biography:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveField = async (field: string, value: string | string[]) => {
    setSaving(true);
    try {
      const response = await fetch(`/api/v1/clients/${patientId}/biography/${field}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value }),
      });

      if (response.ok) {
        toast.success("Gespeichert");
        fetchBiography();
      } else {
        throw new Error("Failed to save");
      }
    } catch (error) {
      toast.error("Speichern nicht möglich");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAdd = async (feld: string, inhalt: string) => {
    try {
      const response = await fetch(`/api/v1/clients/${patientId}/biography/entry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          feld,
          inhalt,
          autorTyp: "pflegekraft",
        }),
      });

      if (response.ok) {
        toast.success("Eintrag hinzugefügt");
        fetchBiography();
      } else {
        throw new Error("Failed to add entry");
      }
    } catch (error) {
      toast.error("Eintrag nicht möglich");
    }
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "leben":
        return (
          <LebenTab
            patientId={patientId}
            value={biography?.lebensgeschichte || ""}
            onSave={(value) => handleSaveField("lebensgeschichte", value)}
            saving={saving}
          />
        );
      case "vorlieben":
        return (
          <VorliebenTab
            patientId={patientId}
            value={biography?.vorlieben || []}
            onSave={(value) => handleSaveField("vorlieben", value)}
            saving={saving}
          />
        );
      case "ressourcen":
        return (
          <RessourcenTab
            patientId={patientId}
            value={biography?.ressourcen || ""}
            onSave={(value) => handleSaveField("ressourcen", value)}
            saving={saving}
          />
        );
      case "kontakte":
        return (
          <KontakteTab
            patientId={patientId}
            value={biography?.sozialesNetz || ""}
            onSave={(value) => handleSaveField("sozialesNetz", value)}
            saving={saving}
          />
        );
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--brand-ink)]" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <BiographieHero
        vorname={patientName?.vorname || "Klient"}
        nachname={patientName?.nachname || ""}
        geburtsdatum={patientName?.geburtsdatum}
        pflegeGrad={patientName?.pflegeGrad}
        zitat={biography?.lebensgeschichte?.slice(0, 100)}
        onClick={() => setActiveTab("leben")}
      />

      <div className="flex items-center justify-between border-b border-gray-200 bg-white mb-4">
        <div className="flex">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? "border-[var(--brand-ink)] text-[var(--brand-ink)]"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 pr-4">
          <button
            type="button"
            onClick={() => setShowQuickAdd(true)}
            className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md text-white bg-[var(--brand-ink)] hover:bg-[var(--brand-slate)]"
          >
            <svg
              className="w-4 h-4 mr-1"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            Schnell
          </button>
          <button
            type="button"
            onClick={() => setShowAngehoerige(true)}
            className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md text-[var(--brand-ink)] bg-white border border-[var(--brand-ink)] hover:bg-[var(--brand-mist)]"
          >
            <svg
              className="w-4 h-4 mr-1"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
              />
            </svg>
            Angehörige
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">{renderTabContent()}</div>

      {showQuickAdd && (
        <QuickAddWidget
          activeTab={activeTab}
          onSave={handleQuickAdd}
          onClose={() => setShowQuickAdd(false)}
        />
      )}

      {showAngehoerige && (
        <AngehoerigeEinladung patientId={patientId} onClose={() => setShowAngehoerige(false)} />
      )}
    </div>
  );
}

function LebenTab({
  patientId,
  value,
  onSave,
  saving,
}: {
  patientId: string;
  value: string;
  onSave: (value: string) => void;
  saving: boolean;
}) {
  const [localValue, setLocalValue] = useState(value);
  const [showEditor, setShowEditor] = useState(false);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleSave = () => {
    onSave(localValue);
  };

  return (
    <div className="space-y-4">
      {!localValue && !showEditor ? (
        <EmptyState
          emptyStateType="first-use"
          icon={BookOpen}
          title="Noch keine Lebensgeschichte"
          description="Beginne damit die Lebensgeschichte zu dokumentieren."
          action={{
            label: "Lebensgeschichte eingeben",
            onClick: () => setShowEditor(true),
          }}
          secondaryAction={{
            label: "Spracheingabe",
            variant: "rainbow",
            onClick: () => {},
            disabled: true,
          }}
        />
      ) : (
        <div>
          <label
            htmlFor="lebensgeschichte"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Lebensgeschichte
          </label>
          <textarea
            id="lebensgeschichte"
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] text-sm"
            rows={12}
            placeholder="Erzählen Sie die Geschichte des Klienten..."
          />
        </div>
      )}
      {(localValue || showEditor) && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-white bg-[var(--brand-ink)] rounded-md hover:bg-[var(--brand-slate)] disabled:opacity-50"
          >
            {saving ? "Speichere..." : "Speichern"}
          </button>
        </div>
      )}
    </div>
  );
}

function VorliebenTab({
  patientId,
  value,
  onSave,
  saving,
}: {
  patientId: string;
  value: string[];
  onSave: (value: string[]) => void;
  saving: boolean;
}) {
  const [inputValue, setInputValue] = useState("");
  const [tags, setTags] = useState(value);

  useEffect(() => {
    setTags(value);
    if (value.length > 0 && document.getElementById("vorlieben-input")) {
      document.getElementById("vorlieben-input")?.focus();
    }
  }, [value]);

  const handleAddTag = () => {
    if (inputValue.trim()) {
      const newTags = [...tags, inputValue.trim()];
      setTags(newTags);
      onSave(newTags);
      setInputValue("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    const newTags = tags.filter((tag) => tag !== tagToRemove);
    setTags(newTags);
    onSave(newTags);
  };

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="vorlieben-input" className="block text-sm font-medium text-gray-700 mb-2">
          Vorlieben hinzufügen
        </label>
        <div className="flex gap-2">
          <input
            id="vorlieben-input"
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleAddTag()}
            className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] text-sm"
            placeholder="Vorliebe eingeben..."
          />
          <button
            type="button"
            onClick={handleAddTag}
            className="px-4 py-2 text-sm font-medium text-white bg-[var(--brand-ink)] rounded-md hover:bg-[var(--brand-slate)]"
          >
            Hinzufügen
          </button>
        </div>
      </div>

      {tags.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-gray-100 text-[var(--brand-slate)]"
            >
              {tag}
              <button
                type="button"
                onClick={() => handleRemoveTag(tag)}
                className="ml-2 text-[var(--brand-ink)] hover:text-[var(--brand-slate)]"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      ) : (
        <EmptyState
          emptyStateType="first-use"
          icon={Star}
          title="Noch keine Vorlieben eingetragen"
          description="Füge die ersten Vorlieben hinzu um die Biografie zu starten."
          secondaryAction={{
            label: "Vorliebe hinzufügen",
            variant: "rainbow",
            onClick: () => {},
            disabled: true,
          }}
        />
      )}
    </div>
  );
}

function RessourcenTab({
  patientId,
  value,
  onSave,
  saving,
}: {
  patientId: string;
  value: string;
  onSave: (value: string) => void;
  saving: boolean;
}) {
  const [localValue, setLocalValue] = useState(value);
  const [showEditor, setShowEditor] = useState(false);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleSave = () => {
    onSave(localValue);
  };

  return (
    <div className="space-y-4">
      {!localValue && !showEditor ? (
        <EmptyState
          emptyStateType="first-use"
          icon={Heart}
          title="Noch keine Ressourcen eingetragen"
          description="Dokumentiere die ersten Ressourcen und Fähigkeiten."
          action={{
            label: "Ressource eingeben",
            onClick: () => setShowEditor(true),
          }}
        />
      ) : (
        <div>
          <label htmlFor="ressourcen" className="block text-sm font-medium text-gray-700 mb-2">
            Ressourcen und Fähigkeiten
          </label>
          <textarea
            id="ressourcen"
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] text-sm"
            rows={8}
            placeholder="Welche Ressourcen und Fähigkeiten hat der Klient?"
          />
        </div>
      )}
      {(localValue || showEditor) && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-white bg-[var(--brand-ink)] rounded-md hover:bg-[var(--brand-slate)] disabled:opacity-50"
          >
            {saving ? "Speichere..." : "Speichern"}
          </button>
        </div>
      )}
    </div>
  );
}

function KontakteTab({
  patientId,
  value,
  onSave,
  saving,
}: {
  patientId: string;
  value: string;
  onSave: (value: string) => void;
  saving: boolean;
}) {
  const [localValue, setLocalValue] = useState(value);
  const [showEditor, setShowEditor] = useState(false);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleSave = () => {
    onSave(localValue);
  };

  return (
    <div className="space-y-4">
      {!localValue && !showEditor ? (
        <EmptyState
          emptyStateType="first-use"
          icon={Users}
          title="Noch keine Kontakte eingetragen"
          description="Dokumentiere die ersten Kontakte und Angehörige."
          action={{
            label: "Kontakt eingeben",
            onClick: () => setShowEditor(true),
          }}
        />
      ) : (
        <div>
          <label htmlFor="kontakte" className="block text-sm font-medium text-gray-700 mb-2">
            Soziales Netz / Angehörige
          </label>
          <textarea
            id="kontakte"
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] text-sm"
            rows={8}
            placeholder="Wichtige Kontakte und Beziehungen..."
          />
        </div>
      )}
      {(localValue || showEditor) && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-white bg-[var(--brand-ink)] rounded-md hover:bg-[var(--brand-slate)] disabled:opacity-50"
          >
            {saving ? "Speichere..." : "Speichern"}
          </button>
        </div>
      )}
    </div>
  );
}
