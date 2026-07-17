"use client";

import { useState, useCallback } from "react";
import {
  ServiceBlock,
  type LeistungsplanungBlock,
  type ServiceBlockEinsatz,
  type ServiceBlockState,
} from "./ServiceBlock";
import { useLpBlocks } from "@/hooks/useLeistungsplanung";
import type { LpEinsatz } from "@/lib/api/leistungsplanung";

interface TimeBlockWorkbenchProps {
  patientId: string;
  planId: string;
  bundesland?: string;
}

const DEFAULT_BLOCKS: LeistungsplanungBlock[] = [
  {
    id: "morgen",
    name: "Morgen",
    zeitfensterStart: "06:00",
    zeitfensterEnd: "09:00",
    reihenfolge: 1,
    isCustom: false,
    einsaetze: [],
  },
  {
    id: "vormittag",
    name: "Vormittag",
    zeitfensterStart: "09:00",
    zeitfensterEnd: "12:00",
    reihenfolge: 2,
    isCustom: false,
    einsaetze: [],
  },
  {
    id: "nachmittag",
    name: "Nachmittag",
    zeitfensterStart: "12:00",
    zeitfensterEnd: "15:00",
    reihenfolge: 3,
    isCustom: false,
    einsaetze: [],
  },
  {
    id: "abend",
    name: "Abend",
    zeitfensterStart: "18:00",
    zeitfensterEnd: "21:00",
    reihenfolge: 4,
    isCustom: false,
    einsaetze: [],
  },
  {
    id: "nacht",
    name: "Nacht",
    zeitfensterStart: "21:00",
    zeitfensterEnd: "06:00",
    reihenfolge: 5,
    isCustom: false,
    einsaetze: [],
  },
];

function mapApiEinsatz(e: LpEinsatz): ServiceBlockEinsatz {
  return {
    id: e.id,
    sgbParagraf: e.sgbParagraf ?? "SGB XI §36",
    leistungskomplexId: e.leistungskomplexId ?? null,
    wochentagBitmask: e.wochentagBitmask,
    wunschzeit: e.wunschzeit ?? null,
    wunschzeitTyp: e.wunschzeitTyp === "fix" ? "fix" : "flex",
    reihenfolge: e.reihenfolge,
  };
}

export function TimeBlockWorkbench({
  patientId,
  planId,
  bundesland = "NRW",
}: TimeBlockWorkbenchProps) {
  const [blockStates, setBlockStates] = useState<Record<string, ServiceBlockState>>({});
  const { data: apiBlocks, isLoading } = useLpBlocks(patientId, planId);

  const blocks: LeistungsplanungBlock[] = (() => {
    if (!apiBlocks || apiBlocks.length === 0) return DEFAULT_BLOCKS;
    const mapped = apiBlocks.map((b) => ({
      id: b.id,
      name: b.name,
      zeitfensterStart: b.zeitfensterStart,
      zeitfensterEnd: b.zeitfensterEnd,
      reihenfolge: b.reihenfolge,
      isCustom: b.isCustom,
      einsaetze: (b.einsaetze ?? []).map(mapApiEinsatz),
    }));
    // Merge: for any DEFAULT_BLOCK name not in apiBlocks, add it empty at the end
    const apiNames = new Set(mapped.map((b) => b.name.toLowerCase()));
    const fillerBlocks = DEFAULT_BLOCKS.filter((d) => !apiNames.has(d.name.toLowerCase())).map(
      (d, i) => ({ ...d, reihenfolge: mapped.length + i + 1 })
    );
    return [...mapped, ...fillerBlocks].sort((a, b) => a.reihenfolge - b.reihenfolge);
  })();

  const handleAddEinsatz = useCallback((blockId: string) => {
    // TODO: Open modal to select leistungskomplex from pool
    console.log("Add Einsatz to block:", blockId);
  }, []);

  const handleRemoveEinsatz = useCallback((blockId: string, einsatzId: string) => {
    // TODO: PATCH /v1/patients/:id/leistungsplanung/:planId/blocks/:blockId/einsaetze/:id DELETE
    console.log("Remove Einsatz:", einsatzId, "from block:", blockId);
  }, []);

  const handleEinsatzChange = useCallback((blockId: string, einsatz: ServiceBlockEinsatz) => {
    // TODO: PATCH einsatz in block via API
    console.log("Update Einsatz:", einsatz, "in block:", blockId);
  }, []);

  const handleStateChange = useCallback((blockId: string, state: ServiceBlockState) => {
    setBlockStates((prev) => ({ ...prev, [blockId]: state }));
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {blocks.map((block) => (
        <ServiceBlock
          key={block.id}
          block={block}
          state={blockStates[block.id] || "default"}
          onStateChange={(state) => handleStateChange(block.id, state)}
          onAddEinsatz={handleAddEinsatz}
          onRemoveEinsatz={handleRemoveEinsatz}
          onEinsatzChange={handleEinsatzChange}
        />
      ))}
    </div>
  );
}
