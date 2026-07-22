"use client";

import { useState } from "react";
import {
  useKlientenLeistungsplanung,
  useCreateKlientenEinsatz,
  useUpdateKlientenEinsatz,
  useDeleteKlientenEinsatz,
  useCloneKlientenEinsatz,
  useAddPosition,
  useDeletePosition,
  useKlientenBudgets,
  useCreateKostenvoranschlag,
} from "@/hooks/useLeistungsplanung";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";
import { Plus, Trash2, Copy, Clock, X } from "lucide-react";
import type {
  KlientenEinsatz,
  AddPositionInput,
  AddUnverplanteLeistungInput,
} from "@/lib/api/leistungsplanung";
import { ConfirmModal } from "@/components/organisms/ConfirmModal";
import { useToast } from "@/components/ui/Toaster";
import { LkKatalogModal } from "./LkKatalogModal";
import { KvPreviewModal } from "./KvPreviewModal";

interface LeistungsplanungKlientenTabProps {
  patientId: string;
}

const BLOCKS = [
  { id: "morgen", dbId: "morgen", name: "Morgen", time: "06:00–09:00" },
  { id: "vormittag", dbId: "mittag", name: "Vormittag", time: "09:00–12:00" },
  { id: "abend", dbId: "abend", name: "Abend", time: "18:00–21:00" },
  { id: "nacht", dbId: "nacht", name: "Nacht", time: "21:00–06:00" },
] as const;

export function LeistungsplanungKlientenTab({ patientId }: LeistungsplanungKlientenTabProps) {
  const [expandedBlocks, setExpandedBlocks] = useState<Record<string, boolean>>({});
  const [editingEinsatz, setEditingEinsatz] = useState<string | null>(null);
  const [showKvModal, setShowKvModal] = useState(false);
  const [showLkModal, setShowLkModal] = useState<{ einsatzId: string } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ einsatzId: string; name: string } | null>(
    null
  );
  const toast = useToast();

  const { data, isLoading, refetch } = useKlientenLeistungsplanung(patientId);
  const createEinsatz = useCreateKlientenEinsatz(patientId);
  const updateEinsatz = useUpdateKlientenEinsatz(patientId);
  const deleteEinsatz = useDeleteKlientenEinsatz(patientId);
  const cloneEinsatz = useCloneKlientenEinsatz(patientId);
  const addPosition = useAddPosition(patientId);
  const deletePosition = useDeletePosition(patientId);
  const { data: budgets } = useKlientenBudgets(patientId);
  const createKv = useCreateKostenvoranschlag(patientId);

  const handleToggleBlock = (blockId: string) => {
    setExpandedBlocks((prev) => ({ ...prev, [blockId]: !prev[blockId] }));
  };

  const handleAddEinsatz = async (blockId: string) => {
    const block = BLOCKS.find((b) => b.id === blockId);
    if (!block) return;

    await createEinsatz.mutateAsync(
      {
        blockId: block.dbId,
        name: block.name,
        reihenfolge: 0,
      },
      {
        onSuccess: () => {
          toast.success(`Einsatz "${block.name}" erstellt`);
        },
        onError: () => {
          toast.error("Fehler beim Erstellen des Einsatzes");
        },
      }
    );
  };

  const handleCloneEinsatz = async (blockId: string, einsatz: KlientenEinsatz) => {
    await cloneEinsatz.mutateAsync(einsatz.id, {
      onSuccess: (newEinsatz) => {
        toast.success(`${newEinsatz.name} erstellt`);
      },
      onError: () => {
        toast.error("Fehler beim Klonen des Einsatzes");
      },
    });
  };

  const handleDeleteEinsatz = async (einsatzId: string, name: string) => {
    await deleteEinsatz.mutateAsync(einsatzId, {
      onSuccess: () => {
        toast.success(`Einsatz "${name}" gelöscht`);
        setDeleteConfirm(null);
      },
      onError: () => {
        toast.error("Fehler beim Löschen des Einsatzes");
      },
    });
  };

  const handleUpdateEinsatz = async (
    einsatzId: string,
    updates: { name?: string; wunschzeit?: string; wunschzeitTyp?: "fix" | "flexibel" }
  ) => {
    await updateEinsatz.mutateAsync(
      { einsatzId, body: updates },
      {
        onSuccess: () => {
          setEditingEinsatz(null);
        },
        onError: () => {
          toast.error("Fehler beim Speichern");
        },
      }
    );
  };

  const handleDeletePosition = async (einsatzId: string, posId: string) => {
    await deletePosition.mutateAsync(
      { einsatzId, posId },
      {
        onSuccess: () => {
          refetch();
          toast.success("Leistung entfernt");
        },
        onError: () => {
          toast.error("Fehler beim Löschen der Leistung");
        },
      }
    );
  };

  const handleAddPosition = async (einsatzId: string, input: AddUnverplanteLeistungInput) => {
    const body: AddPositionInput = {
      leistungskomplexId: input.leistungskomplexId ?? "",
      menge: 1,
      einheit: "einsatz",
      budgetArt: input.budgetArt || "sachleistung",
    };

    await addPosition.mutateAsync(
      { einsatzId, body },
      {
        onSuccess: () => {
          refetch();
          toast.success("Leistung hinzugefügt");
          setShowLkModal(null);
        },
        onError: () => {
          toast.error("Fehler beim Hinzufügen der Leistung");
        },
      }
    );
  };

  const handleCreateKv = async () => {
    await createKv.mutateAsync(undefined, {
      onSuccess: () => {
        toast.success("Kostenvoranschlag erstellt - Status: Entwurf");
        setShowKvModal(false);
        refetch();
      },
      onError: () => {
        toast.error("Fehler beim Erstellen des Kostenvoranschlags");
      },
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[200px] gap-3">
        <Spinner size="lg" />
        <span className="text-sm text-gray-500">Lade Leistungsplanung...</span>
      </div>
    );
  }

  const hasAnyEinsaetze = Object.values(data?.tageszeiten || {}).some(
    (block) => block.einsaetze && block.einsaetze.length > 0
  );

  const getBlockData = (blockId: string) => {
    const block = BLOCKS.find((b) => b.id === blockId);
    if (!block) return { blockId: null, einsaetze: [] };
    return (
      data?.tageszeiten[block.dbId as keyof typeof data.tageszeiten] || {
        blockId: null,
        einsaetze: [],
      }
    );
  };

  if (!hasAnyEinsaetze) {
    return (
      <div className="flex gap-4 min-h-0">
        <div className="flex-[3]">
          <EmptyState
            emptyStateType="first-use"
            icon={Plus}
            title="Keine Einsätze vorhanden"
            description="Erstellen Sie Ihren ersten Einsatz für eine Tageszeit."
            action={{
              label: "+ Einsatz",
              onClick: () => handleAddEinsatz("morgen"),
            }}
          />
        </div>
        <div className="flex-1 min-w-[240px] max-w-[300px] shrink-0">
          <BudgetSidebar budgets={budgets || []} />
        </div>
      </div>
    );
  }

  const allEinsaetze = Object.values(data?.tageszeiten || {})
    .flatMap((block) => block.einsaetze || [])
    .flat();

  return (
    <div className="flex gap-4 min-h-0">
      <div className="flex-[3] space-y-3">
        {/* KV Button in Tab Header */}
        <div className="flex justify-end mb-3">
          <button
            type="button"
            onClick={() => setShowKvModal(true)}
            className="px-4 py-2 text-sm font-medium text-[var(--brand-ink)] hover:bg-[var(--brand-mist)] rounded-md transition-colors flex items-center gap-2"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
            Kostenvoranschlag erstellen
          </button>
        </div>

        {BLOCKS.map((block) => {
          const blockData = getBlockData(block.id);
          const einsaetze = blockData?.einsaetze || [];
          const isExpanded = expandedBlocks[block.id] ?? false;

          return (
            <div
              key={block.id}
              className="bg-white rounded-lg border border-gray-200 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => handleToggleBlock(block.id)}
                className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors min-h-[44px]"
                aria-expanded={isExpanded}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Clock className="h-4 w-4 text-gray-400 shrink-0" />
                  <span className="font-semibold text-sm text-gray-900">{block.name}</span>
                  <span className="text-xs text-gray-500">{block.time}</span>
                  {!isExpanded && einsaetze.length > 0 && (
                    <span className="text-xs text-gray-400 ml-2">
                      {einsaetze.length} {einsaetze.length === 1 ? "Einsatz" : "Einsätze"}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAddEinsatz(block.id);
                    }}
                    className="h-[44px] px-3 text-xs text-[var(--brand-ink)] font-medium
                      hover:bg-[var(--brand-mist)] rounded-md transition-colors flex items-center gap-1"
                    aria-label={`Einsatz zu ${block.name} hinzufügen`}
                  >
                    <Plus className="h-3 w-3" />
                    Einsatz
                  </button>
                  <ClockIcon
                    className={`h-5 w-5 text-gray-400 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
                  />
                </div>
              </button>

              {isExpanded && (
                <div className="px-4 py-3 border-t border-gray-100">
                  {einsaetze.length === 0 ? (
                    <p className="text-sm text-gray-400 py-4 text-center">
                      Noch keine Einsätze. Klicke auf &quot;+ Einsatz&quot; um Leistungen aus dem
                      Pool zuzuweisen.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {einsaetze.map((einsatz) => (
                        <EinsatzCard
                          key={einsatz.id}
                          einsatz={einsatz}
                          blockId={block.id}
                          isEditing={editingEinsatz === einsatz.id}
                          onStartEditing={() => setEditingEinsatz(einsatz.id)}
                          onStopEditing={() => setEditingEinsatz(null)}
                          onUpdate={handleUpdateEinsatz}
                          onClone={() => handleCloneEinsatz(block.id, einsatz)}
                          onDelete={() =>
                            setDeleteConfirm({ einsatzId: einsatz.id, name: einsatz.name })
                          }
                          onDeletePosition={(posId) => handleDeletePosition(einsatz.id, posId)}
                          onAddPosition={() => setShowLkModal({ einsatzId: einsatz.id })}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex-1 min-w-[240px] max-w-[300px] shrink-0">
        <BudgetSidebar budgets={budgets || []} />
      </div>

      {deleteConfirm && (
        <ConfirmModal
          isOpen={true}
          title="Einsatz löschen"
          message={`Möchten Sie "${deleteConfirm.name}" wirklich löschen?`}
          variant="danger"
          onConfirm={() => {
            setDeleteConfirm(null);
            handleDeleteEinsatz(deleteConfirm.einsatzId, deleteConfirm.name);
          }}
          onCancel={() => setDeleteConfirm(null)}
        />
      )}

      {showLkModal && (
        <LkKatalogModal
          bundesland="NRW"
          onAdd={(input) => {
            if (showLkModal) {
              handleAddPosition(showLkModal.einsatzId, input);
            }
          }}
          onClose={() => setShowLkModal(null)}
        />
      )}

      {showKvModal && (
        <KvPreviewModal
          einsaetze={allEinsaetze}
          onConfirm={handleCreateKv}
          onCancel={() => setShowKvModal(false)}
        />
      )}
    </div>
  );
}

interface EinsatzCardProps {
  einsatz: KlientenEinsatz;
  blockId: string;
  isEditing: boolean;
  onStartEditing: () => void;
  onStopEditing: () => void;
  onUpdate: (
    einsatzId: string,
    updates: { name?: string; wunschzeit?: string; wunschzeitTyp?: "fix" | "flexibel" }
  ) => void;
  onClone: () => void;
  onDelete: () => void;
  onDeletePosition: (posId: string) => void;
  onAddPosition: (einsatzId: string) => void;
}

function EinsatzCard({
  einsatz,
  blockId,
  isEditing,
  onStartEditing,
  onStopEditing,
  onUpdate,
  onClone,
  onDelete,
  onDeletePosition,
  onAddPosition,
}: EinsatzCardProps) {
  const [localName, setLocalName] = useState(einsatz.name);
  const [localTime, setLocalTime] = useState(einsatz.wunschzeit || "");
  const [localType, setLocalType] = useState<"fix" | "flexibel">(
    (einsatz.wunschzeitTyp as "fix" | "flexibel") || "flexibel"
  );

  const handleSave = () => {
    onUpdate(einsatz.id, {
      name: localName,
      wunschzeit: localTime || undefined,
      wunschzeitTyp: localType,
    });
  };

  const handleCancel = () => {
    setLocalName(einsatz.name);
    setLocalTime(einsatz.wunschzeit || "");
    setLocalType((einsatz.wunschzeitTyp as "fix" | "flexibel") || "flexibel");
    onStopEditing();
  };

  return (
    <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg border border-gray-100">
      <div className="flex-1 min-w-0">
        {isEditing ? (
          <div className="space-y-2">
            <input
              type="text"
              value={localName}
              onChange={(e) => setLocalName(e.target.value)}
              className="w-full text-sm font-medium text-gray-900 border rounded px-2 py-1"
              placeholder="Name"
            />
            <div className="flex items-center gap-2">
              <input
                type="time"
                value={localTime}
                onChange={(e) => setLocalTime(e.target.value)}
                className="text-xs border rounded px-2 py-1"
              />
              <select
                value={localType}
                onChange={(e) => setLocalType(e.target.value as "fix" | "flexibel")}
                className="text-xs border rounded px-2 py-1"
              >
                <option value="fix">Fix</option>
                <option value="flexibel">Flexibel</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSave}
                className="text-xs px-2 py-1 bg-[var(--brand-ink)] text-white rounded"
              >
                Speichern
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="text-xs px-2 py-1 border rounded"
              >
                Abbrechen
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-900">{einsatz.name}</span>
            {einsatz.wunschzeit && (
              <>
                <span className="text-xs text-gray-500">{einsatz.wunschzeit}</span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full border ${
                    einsatz.wunschzeitTyp === "fix"
                      ? "bg-[var(--brand-ink)] text-white border-[var(--brand-ink)]"
                      : "bg-white text-gray-600 border-gray-300"
                  }`}
                >
                  {einsatz.wunschzeitTyp === "fix" ? "fix" : "flexibel"}
                </span>
              </>
            )}
          </div>
        )}

        <div className="mt-2 space-y-1">
          {einsatz.leistungen?.map((pos) => (
            <div
              key={pos.id}
              className="flex items-center justify-between text-xs py-1 border-b border-gray-200 last:border-0"
            >
              <div className="flex-1">
                <span className="font-medium">{pos.leistungName}</span>
                <span className="text-gray-500 ml-2">
                  {pos.menge} {pos.einheit}
                </span>
                {pos.sgbParagraf && (
                  <span className="text-[10px] ml-2 px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                    {pos.sgbParagraf}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDeletePosition(pos.id)}
                className="text-gray-400 hover:text-red-600 transition-colors"
                aria-label="Leistung löschen"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => onAddPosition(einsatz.id)}
            className="flex items-center gap-1 text-xs text-[var(--brand-ink)] hover:text-[var(--brand-ink)] font-medium mt-2"
          >
            <Plus className="h-3 w-3" />
            Leistung
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {!isEditing && (
          <>
            <button
              type="button"
              onClick={onStartEditing}
              className="p-1.5 text-gray-400 hover:text-[var(--brand-ink)] transition-colors rounded"
              aria-label="Bearbeiten"
            >
              <EditIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClone}
              className="p-1.5 text-gray-400 hover:text-[var(--brand-ink)] transition-colors rounded"
              aria-label="Klonen"
            >
              <Copy className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="p-1.5 text-gray-400 hover:text-red-600 transition-colors rounded"
              aria-label="Löschen"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function BudgetSidebar({ budgets }: { budgets: any[] }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <h3 className="text-sm font-semibold text-gray-900 mb-3">Budget-Übersicht</h3>
      {budgets.length === 0 ? (
        <p className="text-xs text-gray-400">Keine Budgetdaten verfügbar</p>
      ) : (
        <div className="space-y-3">
          {budgets.map((budget) => (
            <div key={budget.id} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-medium">{budget.label}</span>
                <span className="text-gray-600">{(budget.remainingCents / 100).toFixed(2)} €</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full ${budget.remainingCents < 0 ? "bg-red-500" : "bg-[var(--brand-ink)]"}`}
                  style={{
                    width: `${Math.min(100, (budget.usedCents / budget.budgetCents) * 100)}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ClockIcon(props: any) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function EditIcon(props: any) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}
