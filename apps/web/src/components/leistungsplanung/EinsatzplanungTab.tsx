"use client";

import { useEinsatzAssignments } from "@/hooks/useEinsatzAssignments";
import type { UnverplanteLeistung } from "@/lib/api/leistungsplanung";
import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { AlertCircle, CheckCircle, Clock, GripVertical, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

const WOCHENTAGE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"] as const;

type WunschzeitTyp = "fix" | "flexibel" | "beliebig";

interface EinsatzLeistung {
  leistungId: string;
  description: string;
  basePriceCents: number;
  timeMinutes?: number;
  sgbType?: string;
  wunschzeitTyp?: WunschzeitTyp;
  wochentage: number[];
}

interface Einsatz {
  id: string;
  name: string;
  zeitfensterVon: string;
  zeitfensterBis: string;
  leistungen: EinsatzLeistung[];
}

const STANDARD_EINSAETZE: Einsatz[] = [
  {
    id: "frueh",
    name: "Frühdienst",
    zeitfensterVon: "06:00",
    zeitfensterBis: "09:00",
    leistungen: [],
  },
  {
    id: "vormittag",
    name: "Vormittag",
    zeitfensterVon: "09:00",
    zeitfensterBis: "12:00",
    leistungen: [],
  },
  {
    id: "mittag",
    name: "Mittag",
    zeitfensterVon: "12:00",
    zeitfensterBis: "14:00",
    leistungen: [],
  },
  {
    id: "nachmittag",
    name: "Nachmittag",
    zeitfensterVon: "14:00",
    zeitfensterBis: "17:00",
    leistungen: [],
  },
  {
    id: "abend",
    name: "Abend",
    zeitfensterVon: "17:00",
    zeitfensterBis: "21:00",
    leistungen: [],
  },
];

function formatCents(cents: number) {
  return (cents / 100).toLocaleString("de-DE", {
    style: "currency",
    currency: "EUR",
  });
}

function DraggableLeistung({ item }: { item: UnverplanteLeistung }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `pool-${item.id}`,
    data: { type: "pool", item },
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-200 rounded-xl hover:border-emerald-300 hover:shadow-sm cursor-grab active:cursor-grabbing transition-all"
    >
      <GripVertical className="w-3.5 h-3.5 text-gray-300 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-gray-800 truncate">{item.description}</p>
        <div className="flex items-center gap-2 mt-0.5">
          {item.timeMinutes && (
            <span className="text-[11px] text-gray-400">
              <Clock className="inline w-2.5 h-2.5 mr-0.5" />
              {item.timeMinutes}min
            </span>
          )}
          <span className="text-[11px] text-gray-400">{formatCents(item.basePriceCents)}</span>
        </div>
      </div>
    </div>
  );
}

function EinsatzDropZone({
  einsatz,
  onRemoveLeistung,
  onUpdateWochentage,
}: {
  einsatz: Einsatz;
  onRemoveLeistung: (einsatzId: string, leistungId: string) => void;
  onUpdateWochentage: (einsatzId: string, leistungId: string, wochentage: number[]) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: einsatz.id });

  return (
    <div
      ref={setNodeRef}
      className={`flex-1 rounded-2xl border-2 transition-all ${
        isOver ? "border-emerald-400 bg-emerald-50/60 shadow-md" : "border-gray-200 bg-white"
      } overflow-hidden`}
    >
      <div className="px-3 py-2 border-b border-gray-100 bg-gray-50/60">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-700">{einsatz.name}</span>
          <span className="text-[11px] text-gray-400">
            {einsatz.zeitfensterVon}–{einsatz.zeitfensterBis}
          </span>
        </div>
      </div>

      <div className="p-2 min-h-[80px] space-y-2">
        {einsatz.leistungen.length === 0 && (
          <div className="flex items-center justify-center h-16 border border-dashed border-gray-200 rounded-xl">
            <p className="text-[11px] text-gray-400">Leistung hierher ziehen</p>
          </div>
        )}
        {einsatz.leistungen.map((el) => (
          <EinsatzLeistungCard
            key={el.leistungId}
            leistung={el}
            onRemove={() => onRemoveLeistung(einsatz.id, el.leistungId)}
            onUpdateWochentage={(wt) => onUpdateWochentage(einsatz.id, el.leistungId, wt)}
          />
        ))}
      </div>
    </div>
  );
}

function EinsatzLeistungCard({
  leistung,
  onRemove,
  onUpdateWochentage,
}: {
  leistung: EinsatzLeistung;
  onRemove: () => void;
  onUpdateWochentage: (wochentage: number[]) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const toggleTag = (day: number) => {
    const next = leistung.wochentage.includes(day)
      ? leistung.wochentage.filter((d) => d !== day)
      : [...leistung.wochentage, day].sort();
    onUpdateWochentage(next);
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <div className="flex items-center gap-2 px-2.5 py-1.5">
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-medium text-gray-800 truncate">{leistung.description}</p>
          <div className="flex gap-1 mt-1 flex-wrap">
            {WOCHENTAGE.map((tag, i) => {
              const dayNum = i + 1;
              const active = leistung.wochentage.includes(dayNum);
              return (
                <button
                  type="button"
                  key={tag}
                  onClick={() => toggleTag(dayNum)}
                  className={`text-xs px-1.5 py-0.5 rounded font-medium transition-colors ${
                    active
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-gray-100 text-gray-400 hover:bg-gray-200"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>
        <button
          type="button"
          onClick={onRemove}
          className="flex-shrink-0 p-1 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
        >
          <X className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}

interface EinsatzplanungTabProps {
  patientId: string;
  planId: string;
  poolLeistungen: UnverplanteLeistung[];
}

export function EinsatzplanungTab({ patientId, planId, poolLeistungen }: EinsatzplanungTabProps) {
  const [einsaetze, setEinsaetze] = useState<Einsatz[]>(STANDARD_EINSAETZE);
  const [activeItem, setActiveItem] = useState<UnverplanteLeistung | null>(null);
  const [fixKonfliktWarning, setFixKonfliktWarning] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);

  const { query, mutation } = useEinsatzAssignments(patientId, planId, {
    onError: (err: Error) => {
      setToast({ type: "error", msg: err.message || "Fehler beim Speichern" });
      setTimeout(() => setToast(null), 5000);
    },
  });
  const { data: serverData, isLoading: isQueryLoading } = query;

  useEffect(() => {
    if (serverData?.einsaetze) {
      const mappedEinsaetze = serverData.einsaetze.map((einsatz) => ({
        id: einsatz.id,
        name: einsatz.name,
        zeitfensterVon: einsatz.zeitfensterVon,
        zeitfensterBis: einsatz.zeitfensterBis,
        leistungen: einsatz.leistungen.map((l) => ({
          leistungId: l.unverplanteLeistungId,
          description: l.description,
          basePriceCents: l.basePriceCents,
          timeMinutes: l.timeMinutes,
          sgbType: l.sgbType,
          wochentage: l.wochentage,
        })),
      }));
      setEinsaetze(mappedEinsaetze);
    }
  }, [serverData]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const { active } = event;
    if (active.data.current?.type === "pool") {
      setActiveItem(active.data.current.item as UnverplanteLeistung);
    }
  }, []);

  const saveToServer = useCallback(
    (currentEinsaetze: Einsatz[]) => {
      const body = {
        einsaetze: currentEinsaetze.map((einsatz) => ({
          einsatzKey: einsatz.id,
          name: einsatz.name,
          zeitfensterVon: einsatz.zeitfensterVon,
          zeitfensterBis: einsatz.zeitfensterBis,
          sortOrder: 0,
          leistungen: einsatz.leistungen.map((l) => ({
            unverplanteLeistungId: l.leistungId,
            wochentage: l.wochentage,
            sortOrder: 0,
          })),
        })),
      };
      mutation.mutate(body);
    },
    [mutation]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      setActiveItem(null);

      if (!over || active.data.current?.type !== "pool") return;

      const item = active.data.current.item as UnverplanteLeistung;
      const targetEinsatzId = over.id as string;

      setEinsaetze((prev) => {
        const targetEinsatz = prev.find((e) => e.id === targetEinsatzId);
        if (
          item.wunschzeitTyp === "fix" &&
          targetEinsatz?.leistungen.some((l) => l.wunschzeitTyp === "fix")
        ) {
          setFixKonfliktWarning(targetEinsatzId);
        }
        const next = prev.map((einsatz) => {
          if (einsatz.id !== targetEinsatzId) return einsatz;
          if (einsatz.leistungen.some((l) => l.leistungId === item.id)) return einsatz;
          return {
            ...einsatz,
            leistungen: [
              ...einsatz.leistungen,
              {
                leistungId: item.id,
                description: item.description,
                basePriceCents: item.basePriceCents,
                timeMinutes: item.timeMinutes,
                sgbType: item.sgbType ?? undefined,
                wunschzeitTyp: item.wunschzeitTyp,
                wochentage: [1, 2, 3, 4, 5],
              },
            ],
          };
        });
        saveToServer(next);
        return next;
      });
    },
    [saveToServer]
  );

  const handleRemoveLeistung = useCallback(
    (einsatzId: string, leistungId: string) => {
      setEinsaetze((prev) => {
        const next = prev.map((e) =>
          e.id === einsatzId
            ? {
                ...e,
                leistungen: e.leistungen.filter((l) => l.leistungId !== leistungId),
              }
            : e
        );
        saveToServer(next);
        return next;
      });
    },
    [saveToServer]
  );

  const handleUpdateWochentage = useCallback(
    (einsatzId: string, leistungId: string, wochentage: number[]) => {
      setEinsaetze((prev) => {
        const next = prev.map((e) =>
          e.id === einsatzId
            ? {
                ...e,
                leistungen: e.leistungen.map((l) =>
                  l.leistungId === leistungId ? { ...l, wochentage } : l
                ),
              }
            : e
        );
        saveToServer(next);
        return next;
      });
    },
    [saveToServer]
  );

  const isLoading = isQueryLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-12 h-12 rounded-full bg-gray-100 animate-pulse" />
      </div>
    );
  }

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex gap-4">
        <div className="w-52 flex-shrink-0">
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <div className="px-3 py-2.5 border-b border-gray-100 bg-gray-50/60">
              <p className="text-xs font-semibold text-gray-700">Leistungspool</p>
              <p className="text-[11px] text-gray-400 mt-0.5">Auf Einsatz ziehen</p>
            </div>
            <div className="p-2 space-y-2 max-h-[500px] overflow-y-auto">
              {poolLeistungen.length === 0 && (
                <p className="px-2 py-4 text-[11px] text-center text-gray-400">
                  Noch keine Leistungen im Pool
                </p>
              )}
              {poolLeistungen.map((item) => (
                <DraggableLeistung key={item.id} item={item} />
              ))}
            </div>
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-3">
          {einsaetze.map((einsatz) => (
            <div key={einsatz.id} className="flex flex-col gap-1">
              <EinsatzDropZone
                einsatz={einsatz}
                onRemoveLeistung={handleRemoveLeistung}
                onUpdateWochentage={handleUpdateWochentage}
              />
              {fixKonfliktWarning === einsatz.id && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 text-amber-500" />
                  <span className="flex-1">
                    Beide Einsätze haben Fixzeiten — bitte Reihenfolge prüfen.
                  </span>
                  <button
                    type="button"
                    onClick={() => setFixKonfliktWarning(null)}
                    className="flex-shrink-0 p-1 hover:bg-amber-100 rounded transition-colors"
                    aria-label="Warnung schließen"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <DragOverlay>
        {activeItem && (
          <div className="flex items-center gap-2 px-3 py-2 bg-white border-2 border-emerald-400 rounded-xl shadow-lg opacity-95 w-48">
            <GripVertical className="w-3.5 h-3.5 text-emerald-400" />
            <p className="text-xs font-medium text-gray-800 truncate">{activeItem.description}</p>
          </div>
        )}
      </DragOverlay>

      {toast && (
        <div
          className={`fixed bottom-4 right-4 px-4 py-3 rounded-xl shadow-lg border-2 z-50 flex items-center gap-3 ${
            toast.type === "error"
              ? "bg-red-50 border-red-200 text-red-800"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          {toast.type === "error" ? (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          ) : (
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
          )}
          <p className="text-sm font-medium">{toast.msg}</p>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="flex-shrink-0 ml-2 text-gray-400 hover:text-gray-600"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </DndContext>
  );
}
