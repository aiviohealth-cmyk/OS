"use client";

import { useState, useCallback } from "react";
import {
  ServiceBlock,
  type LeistungsplanungBlock,
  type ServiceBlockEinsatz,
  type ServiceBlockState,
} from "./ServiceBlock";
import {
  useUnverplanteLeistungen,
  useAddUnverplanteLeistung,
  useRemoveUnverplanteLeistung,
  useUpdateUnverplanteLeistung,
} from "@/hooks/useLeistungsplanung";
import { EmptyState } from "@/components/ui/EmptyState";
import { ClipboardList, Plus } from "lucide-react";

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

export function TimeBlockWorkbench({
  patientId,
  planId,
  bundesland = "NRW",
}: TimeBlockWorkbenchProps) {
  const [blocks, setBlocks] = useState<LeistungsplanungBlock[]>(DEFAULT_BLOCKS);
  const [blockStates, setBlockStates] = useState<Record<string, ServiceBlockState>>({});

  const { data: poolLeistungen = [] } = useUnverplanteLeistungen(patientId, planId);
  const addMutation = useAddUnverplanteLeistung(patientId, planId);
  const removeMutation = useRemoveUnverplanteLeistung(patientId, planId);
  const updateMutation = useUpdateUnverplanteLeistung(patientId, planId);

  const handleAddEinsatz = useCallback((blockId: string) => {
    console.log("Add Einsatz to block:", blockId);
    // TODO: Open modal to select leistung from pool
  }, []);

  const handleRemoveEinsatz = useCallback((blockId: string, einsatzId: string) => {
    console.log("Remove Einsatz:", einsatzId, "from block:", blockId);
    // TODO: Remove einsatz from block
  }, []);

  const handleEinsatzChange = useCallback((blockId: string, einsatz: ServiceBlockEinsatz) => {
    console.log("Update Einsatz:", einsatz, "in block:", blockId);
    // TODO: Update einsatz in block
  }, []);

  const handleStateChange = useCallback((blockId: string, state: ServiceBlockState) => {
    setBlockStates((prev) => ({ ...prev, [blockId]: state }));
  }, []);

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
